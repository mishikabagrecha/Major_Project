import os
import subprocess
import numpy as np
from PIL import Image
import imageio_ffmpeg

def build_audio_tracks():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    audio_dir = os.path.join(base_dir, "public", "audio")
    temp_dir = os.path.join(base_dir, "public", "audio", "temp")
    os.makedirs(temp_dir, exist_ok=True)

    # 7 Scenes timestamps (starts at ~0.5s into each 4.5s segment)
    timestamps = [0.4, 4.8, 9.2, 13.8, 18.2, 22.8, 27.2]
    total_duration = 31.5

    languages = {
        "hi": {
            "voice": "Lekha",
            "lines": [
                "एक सामान्य भारतीय परिवार घर पर शांति से बैठा है।",
                "अचानक पिताजी के फोन पर बैंक केवाईसी अपडेट का एक फर्जी और खतरनाक मैसेज आता है।",
                "बेटी तुरंत खतरे को पहचानती है और पिताजी को रोककर साइबर सुरक्षा पोर्टल खोलती है।",
                "वे पोर्टल पर जाकर संदिग्ध मैसेज की सुरक्षित रिपोर्ट दर्ज करते हैं।",
                "एआई सिस्टम तुरंत मैसेज की जांच करके उच्च जोखिम वाले फ़िशिंग खतरे की पुष्टि करता है।",
                "पोर्टल की सलाह मानकर परिवार सुरक्षित रहता है और उनकी मेहनत की कमाई बच जाती है।",
                "रक्षा साइबर सुरक्षा पोर्टल। रिपोर्ट करें, समझें, और हमेशा सुरक्षित रहें।"
            ]
        },
        "en": {
            "voice": "Rishi",
            "lines": [
                "A normal Indian family relaxing together at home.",
                "Suddenly, the father receives an urgent fraudulent bank KYC message with a dangerous link.",
                "His daughter spots the scam immediately, stops him, and opens the CyberShield portal.",
                "Together, they submit the suspicious message into the portal to report it safely.",
                "The AI Copilot evaluates the threat and verifies high risk phishing within seconds.",
                "Following the safety guidance, the family stays protected and their hard earned money is saved.",
                "AI Cyber Safety Web Portal for Defence. Report, analyze, and stay cyber aware."
            ]
        },
        "ta": {
            "voice": "Vani",
            "lines": [
                "ஒரு சாதாரண இந்தியக் குடும்பம் வீட்டில் அமைதியாக அமர்ந்துள்ளது.",
                "திடீரென தந்தையின் தொலைபேசிக்கு போலியான வங்கி கேஒய்சி குறுஞ்செய்தி வருகிறது.",
                "மகள் உடனே இந்த ஆபத்தை உணர்ந்து, தந்தையைத் தடுத்து சைபர் பாதுகாப்பு போர்ட்டலைத் திறக்கிறாள்.",
                "அவர்கள் போர்ட்டலில் சந்தேகத்திற்கிடமான தகவல்களைப் பதிவு செய்கிறார்கள்.",
                "ஏஐ தொழில்நுட்பம் உடனடியாக அந்த செய்தியை ஆய்வு செய்து ஆபத்தான ஃபிஷிங் என்று உறுதி செய்கிறது.",
                "போர்ட்டலின் வழிகாட்டுதலைப் பின்பற்றி குடும்பம் பாதுகாப்பாக இருக்கிறது.",
                "பாதுகாப்பு இணையவழி விழிப்புணர்வு போர்டல். புகார் செய்யுங்கள், விழிப்புடன் இருங்கள்."
            ]
        },
        "te": {
            "voice": "Geeta",
            "lines": [
                "ఒక సాధారణ భారతీయ కుటుంబం ఇంట్లో ప్రశాంతంగా కూర్చుంది.",
                "తండ్రి ఫోన్‌కు బ్యాంకు కేవైసీ పేరుతో ఒక ప్రమాదకరమైన నకిలీ మెసేజ్ వస్తుంది.",
                "కూతురు వెంటనే మోసాన్ని గుర్తించి, తండ్రిని ఆపి సైబర్ సెక్యూరిటీ పోర్టల్ తెరుస్తుంది.",
                "వారు పోర్టల్‌లో ఆ అనుమానాస్పద మెసేజ్ వివరాలను నమోదు చేస్తారు.",
                "ఏఐ వ్యవస్థ వెంటనే మెసేజ్‌ను విశ్లేషించి ప్రమాదకరమైన ఫిషింగ్ అని ధృవీకరిస్తుంది.",
                "పోర్టల్ సలహాలు పాటించి కుటుంబం తమ కష్టార్జితాన్ని కాపాడుకుంటుంది.",
                "డిఫెన్స్ సైబర్ సెక్యూరిటీ పోర్టల్. రిపోర్ట్ చేయండి, అవగాహన పొందండి, సురక్షితంగా ఉండండి."
            ]
        },
        "bn": {
            "voice": "Piya",
            "lines": [
                "একটি সাধারণ ভারতীয় পরিবার বাড়িতে শান্তিতে সময় কাটাচ্ছে।",
                "হঠাৎ বাবার ফোনে একটি ভুয়া ব্যাঙ্ক কেওয়াইসি মেসেজ আসে যার সাথে বিপজ্জনক লিঙ্ক রয়েছে।",
                "মেয়েটি বিপদ আঁচ করতে পেরে বাবাকে থামায় এবং সাইবার সুরক্ষা পোর্টাল খোলে।",
                "তারা পোর্টালে গিয়ে সেই সন্দেহজনক বার্তার বিবরণ নথিভুক্ত করে।",
                "এআই সিস্টেম দ্রুত বিশ্লেষণ করে নিশ্চিত করে যে এটি একটি বিপজ্জনক ফিশিং ফাঁদ।",
                "পোর্টালের সঠিক নির্দেশিকা মেনে পরিবারটি সুরক্ষিত থাকে এবং তাদের টাকা বেঁচে যায়।",
                "প্রতিরক্ষা সাইবার সুরক্ষা পোর্টাল। রিপোর্ট করুন, জানুন এবং সুরক্ষিত থাকুন।"
            ]
        }
    }

    # Generate speech clips and assemble timed track
    for lang, data in languages.items():
        voice = data["voice"]
        lines = data["lines"]
        print(f"Generating audio for {lang} ({voice})...")

        clip_files = []
        for idx, line in enumerate(lines):
            clip_aiff = os.path.join(temp_dir, f"{lang}_scene_{idx+1}.aiff")
            cmd = ["say", "-v", voice, line, "-o", clip_aiff]
            subprocess.run(cmd, check=True)
            clip_files.append(clip_aiff)

        # Build FFmpeg filter_complex to place each clip at exact timestamp
        # Inputs: 7 speech clips + 1 silent base of 31.5s
        inputs = []
        for cf in clip_files:
            inputs.extend(["-i", cf])

        # Filter string to delay each input by its timestamp in ms
        filter_parts = []
        for idx, ts in enumerate(timestamps):
            delay_ms = int(ts * 1000)
            filter_parts.append(f"[{idx}]adelay={delay_ms}|{delay_ms}[a{idx}];")

        mix_inputs = "".join(f"[a{i}]" for i in range(len(timestamps)))
        filter_str = "".join(filter_parts) + f"{mix_inputs}amix=inputs={len(timestamps)}:dropout_transition=0,volume=1.8[out]"

        out_mp3 = os.path.join(audio_dir, f"narration-{lang}.mp3")
        cmd_mix = [
            ffmpeg_exe, "-y",
            *inputs,
            "-filter_complex", filter_str,
            "-map", "[out]",
            "-t", str(total_duration),
            "-c:a", "libmp3lame",
            "-b:a", "192k",
            out_mp3
        ]
        subprocess.run(cmd_mix, check=True, stderr=subprocess.PIPE)
        print(f"Created: {out_mp3}")

    print("All regional audio tracks generated successfully!")


def re_render_ultra_clear_video():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    images_dir = os.path.join(base_dir, "public", "images")
    audio_file = os.path.join(base_dir, "public", "audio", "narration-hi.mp3")
    temp_video = os.path.join(base_dir, "public", "videos", "temp-video.mp4")
    final_video = os.path.join(base_dir, "public", "videos", "cyber-safety-story.mp4")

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
    transition_frames = int(0.6 * fps) # 14 frames smooth crossfade

    print("Re-rendering ultra-clear video frames at maximum fidelity (CRF 16, 8Mbps)...")
    pil_images = []
    for s in scenes:
        p = os.path.join(images_dir, s)
        img = Image.open(p).convert("RGB")
        img = img.resize((width, height), Image.Resampling.LANCZOS)
        pil_images.append(np.array(img, dtype=np.float32))

    writer = imageio_ffmpeg.write_frames(
        temp_video,
        (width, height),
        fps=fps,
        codec="libx264",
        pix_fmt_in="rgb24",
        pix_fmt_out="yuv420p",
        bitrate="8000k",
        ffmpeg_log_level="error"
    )
    writer.send(None)

    def get_zoom_frame(img_np, progress, zoom_in=True):
        # Subtle, elegant slow camera motion
        scale = 1.0 + (0.04 * progress if zoom_in else 0.04 * (1.0 - progress))
        h, w, _ = img_np.shape
        crop_w = int(w / scale)
        crop_h = int(h / scale)
        start_x = (w - crop_w) // 2
        start_y = (h - crop_h) // 2
        
        cropped = img_np[start_y:start_y+crop_h, start_x:start_x+crop_w]
        cropped_pil = Image.fromarray(cropped.astype(np.uint8)).resize((w, h), Image.Resampling.LANCZOS)
        return np.array(cropped_pil, dtype=np.float32)

    total_scenes = len(pil_images)
    for i in range(total_scenes):
        curr_img = pil_images[i]
        next_img = pil_images[i + 1] if i + 1 < total_scenes else None
        zoom_in = (i % 2 == 0)

        for f in range(frames_per_scene):
            prog = f / float(frames_per_scene)
            frame = get_zoom_frame(curr_img, prog, zoom_in=zoom_in)

            remaining_frames = frames_per_scene - f
            if remaining_frames <= transition_frames and next_img is not None:
                alpha = 1.0 - (remaining_frames / float(transition_frames))
                next_frame = get_zoom_frame(next_img, 0.0, zoom_in=not zoom_in)
                frame = (1.0 - alpha) * frame + alpha * next_frame

            writer.send(frame.astype(np.uint8).tobytes())

    writer.close()

    # Now multiplex video with the default Hindi audio track & faststart streaming
    print("Muxing video with native Hindi audio track and faststart...")
    cmd_mux = [
        ffmpeg_exe, "-y",
        "-i", temp_video,
        "-i", audio_file,
        "-c:v", "copy",
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        final_video
    ]
    subprocess.run(cmd_mux, check=True)
    if os.path.exists(temp_video):
        os.remove(temp_video)

    mb = os.path.getsize(final_video) / (1024 * 1024)
    print(f"Ultra-clear video with native audio created: {final_video} ({mb:.2f} MB)")


if __name__ == "__main__":
    build_audio_tracks()
    re_render_ultra_clear_video()
