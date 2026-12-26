"""Assemble the static R11 release from reviewed assets and committed source."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path, PurePosixPath
import os
import shutil
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ARCHIVE_SHA256 = "cadb98f0d682f6b9feb3232369af90c1e089db29f6e1305cb6be5064f4906c13"
ROOT = Path(__file__).resolve().parent


def digest(path):
    with path.open("rb") as source:
        from hashlib import file_digest
        return file_digest(source, "sha256").hexdigest()


def assemble(archive_path, output):
    if output.exists() or output.is_symlink():
        raise ValueError(f"Choose a new output directory: {output}")
    if digest(archive_path) != ARCHIVE_SHA256:
        raise ValueError("The R11 review archive does not match the signed-off input hash")
    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix=".oriental-r11-", dir=output.parent) as temporary:
        stage = Path(temporary) / "release"
        stage.mkdir()
        with ZipFile(archive_path) as archive:
            for item in archive.infolist():
                path = PurePosixPath(item.filename)
                if path.is_absolute() or ".." in path.parts or "\\" in item.filename:
                    raise ValueError(f"Unsafe archive path: {item.filename}")
                if item.is_dir() or not path.parts or path.parts[0] != "site":
                    continue
                relative = Path(*path.parts[1:])
                target = stage / relative
                target.parent.mkdir(parents=True, exist_ok=True)
                committed = ROOT / "site" / relative
                with archive.open(item) as reviewed:
                    if committed.is_file():
                        content = committed.read_bytes()
                        if content != reviewed.read():
                            raise ValueError(f"Committed source diverges from reviewed ZIP: {relative}")
                        with target.open("xb") as dest:
                            dest.write(content)
                    else:
                        with target.open("xb") as dest:
                            shutil.copyfileobj(reviewed, dest)
        for line in (ROOT / "SHA256SUMS.txt").read_text(encoding="utf-8").splitlines():
            expected, path = line.split("  ", 1)
            if path.startswith("site/") and digest(stage / path[5:]) != expected:
                raise ValueError(f"Output checksum mismatch: {path}")
        if output.exists():
            raise FileExistsError(output)
        os.rename(stage, output)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="PO-R11-Entrance-WebGL-Review.zip")
    parser.add_argument("output", type=Path, help="New static document root")
    args = parser.parse_args()
    try:
        assemble(args.archive.resolve(), args.output.absolute())
    except (OSError, ValueError) as error:
        parser.exit(1, f"{error}\n")
    print(f"Verified R11 document root: {args.output}")


if __name__ == "__main__":
    main()
