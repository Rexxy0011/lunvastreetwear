import os
import sys
import subprocess
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

DOWNLOADS = "/Users/rex/.gemini/antigravity/brain/e8459622-10af-44b0-8c2a-6d914dd7c533/browser_sandbox/downloads"
OUT_VIDEOS = "/Users/rex/.gemini/antigravity/scratch/arkv-runway/public/videos"
SCRATCH = "/Users/rex/.gemini/antigravity/brain/e8459622-10af-44b0-8c2a-6d914dd7c533/scratch"

os.makedirs(OUT_VIDEOS, exist_ok=True)

# (look_id, mp4_filename, lower_lum_thresh, protect_white_socks)
VIDEO_JOBS = [
    ("lunva-01", "Model_posing_in_grey_tee_35a3eee0.mp4", 228.0, False),
    ("lunva-02", "Model_poses_on_runway_a06ef3aa.mp4", 216.0, True),
    ("lunva-03", "Model_modeling_hoodie_in_studio_7f3150a1.mp4", 224.0, False),
    ("lunva-04", "Model_posing_in_studio_23685594.mp4", 216.0, True),
    ("lunva-06", "Model_poses_in_studio_bd020f70.mp4", 216.0, True),
    ("lunva-07", "Model_posing_in_studio_b4078e2a.mp4", 216.0, True),
    ("lunva-08", "Model_posing_in_studio_01e62fd1.mp4", 224.0, False),
    ("lunva-09", "Model_performing_runway_pose_35efc898.mp4", 224.0, False),
]


def flood_fill_small(mask_small: np.ndarray) -> np.ndarray:
    """Fast border-seeded BFS on downsampled boolean mask."""
    sh, sw = mask_small.shape
    bg = np.zeros((sh, sw), dtype=bool)
    q = deque()
    for x in range(sw):
        if mask_small[0, x]:
            bg[0, x] = True
            q.append((0, x))
        if mask_small[sh - 1, x]:
            bg[sh - 1, x] = True
            q.append((sh - 1, x))
    for y in range(sh):
        if mask_small[y, 0] and not bg[y, 0]:
            bg[y, 0] = True
            q.append((y, 0))
        if mask_small[y, sw - 1] and not bg[y, sw - 1]:
            bg[y, sw - 1] = True
            q.append((y, sw - 1))
    while q:
        cy, cx = q.popleft()
        if cy > 0 and not bg[cy - 1, cx] and mask_small[cy - 1, cx]:
            bg[cy - 1, cx] = True
            q.append((cy - 1, cx))
        if cy + 1 < sh and not bg[cy + 1, cx] and mask_small[cy + 1, cx]:
            bg[cy + 1, cx] = True
            q.append((cy + 1, cx))
        if cx > 0 and not bg[cy, cx - 1] and mask_small[cy, cx - 1]:
            bg[cy, cx - 1] = True
            q.append((cy, cx - 1))
        if cx + 1 < sw and not bg[cy, cx + 1] and mask_small[cy, cx + 1]:
            bg[cy, cx + 1] = True
            q.append((cy, cx + 1))
    return bg


def keep_largest_small(fg_small: np.ndarray) -> np.ndarray:
    """Keep only the single largest connected foreground component on downsampled mask."""
    sh, sw = fg_small.shape
    vis = np.zeros((sh, sw), dtype=bool)
    best = []
    ys, xs = np.where(fg_small)
    for sy, sx in zip(ys, xs):
        if vis[sy, sx]:
            continue
        comp = []
        q = deque([(sy, sx)])
        vis[sy, sx] = True
        while q:
            cy, cx = q.popleft()
            comp.append((cy, cx))
            if cy > 0 and fg_small[cy - 1, cx] and not vis[cy - 1, cx]:
                vis[cy - 1, cx] = True
                q.append((cy - 1, cx))
            if cy + 1 < sh and fg_small[cy + 1, cx] and not vis[cy + 1, cx]:
                vis[cy + 1, cx] = True
                q.append((cy + 1, cx))
            if cx > 0 and fg_small[cy, cx - 1] and not vis[cy, cx - 1]:
                vis[cy, cx - 1] = True
                q.append((cy, cx - 1))
            if cx + 1 < sw and fg_small[cy, cx + 1] and not vis[cy, cx + 1]:
                vis[cy, cx + 1] = True
                q.append((cy, cx + 1))
        if len(comp) > len(best):
            best = comp
    out = np.zeros((sh, sw), dtype=bool)
    for cy, cx in best:
        out[cy, cx] = True
    return out


def mat_frame(arr_u8: np.ndarray, lower_lum: float, protect_socks: bool) -> np.ndarray:
    """Convert a 720x1280 pure-white studio RGB frame into clean anti-aliased RGBA."""
    arr = arr_u8.astype(np.float32)
    h, w, _ = arr.shape

    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    chroma = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)

    y_norm = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    x_norm = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :]

    # Floor & outer margins have subtle soft light-grey gradient
    lower_zone = y_norm > 0.72
    under_feet = y_norm > 0.905
    outer_zone = (x_norm < 0.14) | (x_norm > 0.86)

    # White socks sit at lum ~215-232 (y in 0.78..0.88); studio floor shadow below soles (y > 0.905) is neutral grey ~214-232
    floor_thresh = 231.0 if protect_socks else lower_lum
    lum_thresh = np.full((h, w), 233.0, dtype=np.float32)
    lum_thresh = np.where(outer_zone, 214.0, lum_thresh)
    lum_thresh = np.where(lower_zone, floor_thresh, lum_thresh)
    lum_thresh = np.where(under_feet, 212.0, lum_thresh)
    chroma_thresh = np.where(lower_zone | outer_zone | under_feet, 14.0, 10.0)

    is_bg_cand = (lum >= lum_thresh) & (chroma <= chroma_thresh)

    # Downsample 4x for ultra-fast border-connected flood fill + largest component cleanup
    step = 4
    small_cand = is_bg_cand[::step, ::step]
    small_bg = flood_fill_small(small_cand)
    # Keep only the single largest connected foreground body when background succeeded (>35% bg)
    if small_bg.mean() > 0.35:
        small_fg = keep_largest_small(~small_bg)
        small_bg = ~small_fg

    # Upsample exterior background region and refine against full-res is_bg_cand
    bg_coarse = np.repeat(np.repeat(small_bg, step, axis=0), step, axis=1)[:h, :w]
    dil_c = bg_coarse.copy()
    dil_c[:-4, :] |= bg_coarse[4:, :]
    dil_c[4:, :] |= bg_coarse[:-4, :]
    dil_c[:, :-4] |= bg_coarse[:, 4:]
    dil_c[:, 4:] |= bg_coarse[:, :-4]

    # Anything solidly inside coarse bg (eroded by 4px) is unconditionally background (kills floating speckles!)
    ero_c = bg_coarse.copy()
    ero_c[:-4, :] &= bg_coarse[4:, :]
    ero_c[4:, :] &= bg_coarse[:-4, :]
    ero_c[:, :-4] &= bg_coarse[:, 4:]
    ero_c[:, 4:] &= bg_coarse[:, :-4]

    bg = ero_c | (dil_c & is_bg_cand)

    # Also clear bright enclosed pure-white gaps (between legs, under arms)
    inner_white = (lum >= 243.0) & (chroma <= 5.0) & (~bg)
    if protect_socks:
        inner_white &= ~((y_norm >= 0.78) & (y_norm <= 0.89))
        inner_white &= ~(y_norm < 0.22)
    bg |= inner_white

    # Smooth 2px anti-aliased edge feathering
    alpha = np.where(bg, 0.0, 255.0).astype(np.float32)

    dil1 = np.zeros_like(bg)
    dil1[:-1, :] |= bg[1:, :]
    dil1[1:, :] |= bg[:-1, :]
    dil1[:, :-1] |= bg[:, 1:]
    dil1[:, 1:] |= bg[:, :-1]
    edge1 = dil1 & (~bg)

    dil2 = np.zeros_like(bg)
    dil2[:-1, :] |= dil1[1:, :]
    dil2[1:, :] |= dil1[:-1, :]
    dil2[:, :-1] |= dil1[:, 1:]
    dil2[:, 1:] |= dil1[:, :-1]
    edge2 = dil2 & (~dil1)

    for ring, max_a in ((edge1, 0.82), (edge2, 0.95)):
        soft = np.clip((252.0 - lum[ring]) / 38.0, 0.0, 1.0)
        soft = np.maximum(soft, np.clip(chroma[ring] / 22.0, 0.0, 1.0))
        alpha[ring] = np.minimum(alpha[ring], soft * 255.0 * max_a)

    # Light 0.6px blur on alpha edge
    alpha_img = Image.fromarray(np.clip(alpha, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.6))
    alpha_final = np.array(alpha_img, dtype=np.float32)
    alpha_final = np.where((~bg) & (~dil2), 255.0, alpha_final)
    alpha_final = np.where(bg, 0.0, alpha_final)

    # White-fringe color decontamination
    a_norm = alpha_final / 255.0
    rgb_out = arr.copy()
    semi = (a_norm > 0.05) & (a_norm < 0.95)
    for c in range(3):
        ch = rgb_out[:, :, c]
        ch[semi] = np.clip((ch[semi] - 255.0 * (1.0 - a_norm[semi])) / a_norm[semi], 0.0, 255.0)
        rgb_out[:, :, c] = ch

    return np.dstack([rgb_out.astype(np.uint8), alpha_final.astype(np.uint8)])


def process_video(look_id: str, mp4_name: str, lower_lum: float, protect_socks: bool, make_preview: bool = False):
    src = os.path.join(DOWNLOADS, mp4_name)
    out_webm = os.path.join(OUT_VIDEOS, f"{look_id}.webm")
    out_poster = os.path.join(OUT_VIDEOS, f"{look_id}-poster.png")

    # Probe dimensions
    w, h = 720, 1280
    frame_bytes = w * h * 3

    # Decode all RGB frames via ffmpeg
    dec = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        stdout=subprocess.PIPE,
    )
    raw = dec.stdout.read()
    dec.wait()

    n_frames = len(raw) // frame_bytes
    frames_rgb = np.frombuffer(raw[: n_frames * frame_bytes], dtype=np.uint8).reshape((n_frames, h, w, 3))

    # Mat all frames & track union bounding box so feet sit cleanly at bottom: 0 and turns never clip!
    matted = []
    min_x, min_y, max_x, max_y = w, h, 0, 0

    for i in range(n_frames):
        rgba = mat_frame(frames_rgb[i], lower_lum, protect_socks)
        matted.append(rgba)
        if i == 0 or i % 4 == 0:
            ys, xs = np.where(rgba[:, :, 3] > 32)
            if len(ys) > 0:
                min_x = min(min_x, int(xs.min()))
                max_x = max(max_x, int(xs.max()))
                min_y = min(min_y, int(ys.min()))
                max_y = max(max_y, int(ys.max()))

    pad_x, pad_top, pad_bottom = 20, 18, 4
    x1 = max(0, min_x - pad_x)
    y1 = max(0, min_y - pad_top)
    x2 = min(w, max_x + pad_x)
    y2 = min(h, max_y + pad_bottom)

    # Make even dimensions for VP9/YUV420p
    cw = (x2 - x1) & ~1
    ch = (y2 - y1) & ~1
    x2 = x1 + cw
    y2 = y1 + ch

    # Save exact Frame 0 poster PNG (100% pixel-aligned handoff!)
    Image.fromarray(matted[0][y1:y2, x1:x2]).save(out_poster, "PNG", optimize=True)

    # Encode transparent VP9 WebM (yuva420p)
    enc = subprocess.Popen(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgba",
            "-s",
            f"{cw}x{ch}",
            "-r",
            "24",
            "-i",
            "-",
            "-c:v",
            "libvpx-vp9",
            "-pix_fmt",
            "yuva420p",
            "-b:v",
            "0",
            "-crf",
            "30",
            "-deadline",
            "good",
            "-cpu-used",
            "3",
            "-auto-alt-ref",
            "0",
            "-an",
            out_webm,
        ],
        stdin=subprocess.PIPE,
    )
    for rgba in matted:
        enc.stdin.write(np.ascontiguousarray(rgba[y1:y2, x1:x2]).tobytes())
    enc.stdin.close()
    enc.wait()

    size_kb = os.path.getsize(out_webm) / 1024.0
    print(f"Encoded {look_id}.webm ({cw}x{ch}, {n_frames} frames, {size_kb:.0f} KB)")

    if make_preview:
        sample_idxs = [0, n_frames // 4, n_frames // 2, (3 * n_frames) // 4]
        cell_w, cell_h = 260, 420
        sheet = Image.new("RGB", (len(sample_idxs) * cell_w, cell_h), (239, 236, 230))
        for k, idx in enumerate(sample_idxs):
            im = Image.fromarray(matted[idx][y1:y2, x1:x2])
            im.thumbnail((cell_w - 20, cell_h - 20), Image.Resampling.LANCZOS)
            sheet.paste(im, (k * cell_w + (cell_w - im.width) // 2, cell_h - im.height - 10), im)
        p_path = f"{SCRATCH}/{look_id}_video_mat_verify.jpg"
        sheet.save(p_path, "JPEG", quality=92)
        print("Saved preview:", p_path)


if __name__ == "__main__":
    only = sys.argv[1] if len(sys.argv) > 1 else None
    for look_id, mp4_name, lower_lum, protect_socks in VIDEO_JOBS:
        if only and look_id != only:
            continue
        process_video(look_id, mp4_name, lower_lum, protect_socks, make_preview=(only is not None or look_id in ("lunva-01", "lunva-02")))
