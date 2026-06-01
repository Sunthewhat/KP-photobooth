import { useState, useRef, useEffect, useCallback } from "react";
import "./index.css";

import template1 from "./asset/image/template1.png";
import template2 from "./asset/image/template2.png";
import template3 from "./asset/image/template3.png";
import template4 from "./asset/image/template4.png";

import shutterImg from "./asset/image/shutter.png";

const templates = [template1, template2, template3, template4] as const;

export function App() {
	const [selectedTemplate, setSelectedTemplate] = useState(0);
	const [capturedImage, setCapturedImage] = useState<string | null>(null);
	const [rawCapture, setRawCapture] = useState<string | null>(null);
	const videoRef = useRef<HTMLVideoElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const streamRef = useRef<MediaStream | null>(null);

	useEffect(() => {
		startCamera();
		return () => {
			if (streamRef.current) {
				streamRef.current.getTracks().forEach((track) => track.stop());
			}
		};
	}, []);

	const startCamera = async () => {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({
				video: { facingMode: "user", width: 1792, height: 1380 },
			});
			streamRef.current = stream;
			if (videoRef.current) {
				videoRef.current.srcObject = stream;
			}
		} catch (err) {
			console.error("Camera access denied:", err);
		}
	};

	const takePhoto = useCallback(() => {
		const video = videoRef.current;
		const canvas = canvasRef.current;
		if (!video || !canvas) return;

		canvas.width = video.videoWidth;
		canvas.height = video.videoHeight;
		const ctx = canvas.getContext("2d")!;
		ctx.translate(canvas.width, 0);
		ctx.scale(-1, 1);
		ctx.drawImage(video, 0, 0);

		setRawCapture(canvas.toDataURL("image/png"));
		setCapturedImage(canvas.toDataURL("image/png"));
	}, []);

	const getComposited = useCallback((): Promise<string> => {
		return new Promise((resolve) => {
			const canvas = canvasRef.current!;
			const ctx = canvas.getContext("2d")!;
			const rawImg = new Image();
			rawImg.src = rawCapture!;
			rawImg.onload = () => {
				canvas.width = rawImg.width;
				canvas.height = rawImg.height;
				ctx.drawImage(rawImg, 0, 0);
				const templateImg = new Image();
				templateImg.src = templates[selectedTemplate] as string;
				templateImg.onload = () => {
					ctx.drawImage(templateImg, 0, 0, canvas.width, canvas.height);
					resolve(canvas.toDataURL("image/png"));
				};
			};
		});
	}, [rawCapture, selectedTemplate]);

	const retake = () => {
		setCapturedImage(null);
		setRawCapture(null);
		setTimeout(() => {
			if (videoRef.current && streamRef.current) {
				videoRef.current.srcObject = streamRef.current;
			}
		}, 0);
	};

	return (
		<div className="flex flex-col items-center gap-6 p-6 w-screen h-screen bg-[#FFF9EE]">
			{/* Template selection buttons */}
			<div className="flex gap-12 justify-center">
				{templates.map((_, i) => (
					<button
						key={i}
						onClick={() => setSelectedTemplate(i)}
						className={`px-6 py-2 rounded-full font-semibold text-xl flex items-center justify-center transition-all ${
							selectedTemplate === i
								? "bg-[#FFF9EE] text-[#4B2E1B] border-[#4B2E1B] border"
								: "bg-[#4B2E1B] text-[#FFF9EE] hover:opacity-80"
						}`}
					>
						{i + 1}
					</button>
				))}
			</div>

			{/* Preview area */}
			<div className="relative aspect-4/3 max-w-full self-center border-4 border-[#3d2b1f] rounded-md overflow-hidden bg-black flex-1 min-h-0">
				{/* Camera feed or captured image */}
				{rawCapture ? (
					<img
						src={rawCapture}
						className="absolute inset-0 w-full h-full object-cover"
					/>
				) : (
					<video
						ref={videoRef}
						autoPlay
						playsInline
						muted
						className="absolute inset-0 w-full h-full object-cover -scale-x-100"
					/>
				)}

				{/* Template overlay */}
				<img
					src={templates[selectedTemplate]}
					className="absolute inset-0 w-full h-full object-fill pointer-events-none z-10"
				/>
			</div>

			{/* Shutter button or retake */}
			{capturedImage ? (
				<div className="flex gap-4">
					<button
						onClick={retake}
						className="px-6 py-3 bg-[#5c3d2e] text-white rounded-full font-bold hover:bg-[#3d2b1f] transition-colors"
					>
						Retake
					</button>
					<button
						onClick={async () => {
							const dataUrl = await getComposited();
							const a = document.createElement("a");
							a.href = dataUrl;
							a.download = "picbooth-photo.png";
							a.click();
						}}
						className="px-6 py-3 bg-red-500 text-white rounded-full font-bold hover:bg-red-600 transition-colors"
					>
						Save
					</button>
					<button
						onClick={async () => {
							try {
								const dataUrl = await getComposited();
								const res = await fetch(dataUrl);
								const blob = await res.blob();
								const file = new File([blob], "picbooth-photo.png", {
									type: "image/png",
								});
								await navigator.share({ files: [file] });
							} catch {}
						}}
						className="px-6 py-3 bg-blue-500 text-white rounded-full font-bold hover:bg-blue-600 transition-colors"
					>
						Share
					</button>
				</div>
			) : (
				<button
					onClick={takePhoto}
					className="hover:scale-105 transition-transform active:scale-95"
				>
					<img src={shutterImg} alt="Shutter" className="w-28 h-28" />
				</button>
			)}

			<canvas ref={canvasRef} className="hidden" />
		</div>
	);
}

export default App;
