import shutil
from pathlib import Path

STORAGE_ROOT = Path(__file__).resolve().parent.parent / "storage"


class LocalMediaStorage:
    """Local disk media storage (S3-compatible interface for future swap)."""

    def __init__(self, root: Path = STORAGE_ROOT) -> None:
        self.root = root
        self.root.mkdir(parents=True, exist_ok=True)

    def save(self, workspace_id: str, filename: str, data: bytes) -> Path:
        ws_dir = self.root / workspace_id
        ws_dir.mkdir(parents=True, exist_ok=True)
        dest = ws_dir / Path(filename).name
        dest.write_bytes(data)
        return dest


def ffmpeg_available() -> bool:
    return shutil.which("ffmpeg") is not None
