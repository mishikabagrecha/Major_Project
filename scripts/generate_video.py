import os
import sys
import numpy as np
from PIL import Image
import imageio_ffmpeg

def create_cinematic_video():
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    images_dir = os.path.join(base_dir, "public", "images")
    output_video = os.path.join(base_dir, "public", "videos", "cyber-safety-story.mp4")

    os.makedirs(os.path.dirname(output_video), exist_ok=True)

    scenes = [
        "scene1-family.jpg",
        "scene2-phishing-sms.jpg",
        "scene3-solution.jpg",
        "scene4-reporting.jpg",
        "scene5-analysis.jpg",
        "scene6-resolution.jpg",
        "scene7-ending.jpg"
    ]

    width, height = 1920, 1080
    fps = 24
    scene_duration_sec = 4.5
    frames_per_scene = int(scene_duration_sec * fps)
    transition_frames = int(0.75 * fps) # 18 frames crossfade

    print(f"Loading {len(scenes)} scenes from {images_dir}...")
    pil_images = []
    for s in scenes:
        p = os.path.join(images_dir, s)
        if not os.path.exists(p):
            raise FileNotFoundError(f"Missing scene image: {p}")
        img = Image.open(p).convert("RGB")
        # Resize/crop to exactly 1920x1080
        img = img.resize((width, height), Image.Resampling.LANCZOS)
        pil_images.append(np.array(img, dtype=np.float32))

    writer = imageio_ffmpeg.write_frames(
        output_video,
        (width, height),
        fps=fps,
        codec="libx264",
        pix_fmt_in="rgb24",
        pix_fmt_out="yuv420p",
        bitrate="4000k",
        ffmpeg_log_level="error"
    )
    writer.send(None) # initialize generator

    def get_zoom_frame(img_np, progress, zoom_in=True):
        # Progress from 0.0 to 1.0
        # Gentle scale from 1.0 to 1.05
        scale = 1.0 + (0.05 * progress if zoom_in else 0.05 * (1.0 - progress))
        h, w, _ = img_np.shape
        crop_w = int(w / scale)
        crop_h = int(h / scale)
        start_x = (w - crop_w) // 2
        start_y = (h - crop_h) // 2
        
        cropped = img_np[start_y:start_y+crop_h, start_x:start_x+crop_w]
        cropped_pil = Image.fromarray(cropped.astype(np.uint8)).resize((w, h), Image.Resampling.BILINEAR)
        return np.array(cropped_pil, dtype=np.float32)

    total_scenes = len(pil_images)
    print("Synthesizing cinematic frames with Ken Burns pan/zoom and seamless crossfades...")

    for i in range(total_scenes):
        curr_img = pil_images[i]
        next_img = pil_images[i + 1] if i + 1 < total_scenes else None
        
        # Alternate subtle zoom in and zoom out for dynamic cinematic feel
        zoom_in = (i % 2 == 0)

        for f in range(frames_per_scene):
            prog = f / float(frames_per_scene)
            frame = get_zoom_frame(curr_img, prog, zoom_in=zoom_in)

            # Check if we are in crossfade region at the end of the scene
            remaining_frames = frames_per_scene - f
            if remaining_frames <= transition_frames and next_img is not None:
                alpha = 1.0 - (remaining_frames / float(transition_frames)) # 0.0 to 1.0
                next_frame = get_zoom_frame(next_img, 0.0, zoom_in=not zoom_in)
                frame = (1.0 - alpha) * frame + alpha * next_frame

            writer.send(frame.astype(np.uint8).tobytes())

    writer.close()
    file_size_mb = os.path.getsize(output_video) / (1024 * 1024)
    print(f"Video successfully created: {output_video} ({file_size_mb:.2f} MB)")

if __name__ == "__main__":
    create_cinematic_video()
