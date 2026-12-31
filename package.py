"""Build a deterministic store ZIP or compare the release against the source tree."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZIP_STORED, ZipFile, ZipInfo

BASE = Path(__file__).resolve().parent
EXT = BASE / 'extension'
FILES = ('manifest.json', 'defaults.js', 'video.js', 'video.css', 'popup.js',
         'popup.html', 'popup.css', 'icons/16.png', 'icons/32.png', 'icons/48.png',
         'icons/128.png')


def release_files():
    out = {}
    for name in (*FILES, 'LICENSE.txt'):
        src = BASE / 'LICENSE' if name == 'LICENSE.txt' else EXT / name
        if src.is_symlink() or BASE not in src.resolve().parents:
            raise ValueError('Unsafe source path: ' + name)
        data = src.read_bytes()
        if not name.endswith('.png'):
            data = data.replace(b'\r\n', b'\n')
        out[name] = data
    return out


def compare(actual, expected):
    errors = []
    for name in sorted(actual.keys() | expected.keys()):
        if name not in expected:
            errors.append('Unexpected: ' + name)
        elif name not in actual:
            errors.append('Missing: ' + name)
        elif expected[name] != actual[name]:
            errors.append('Changed: ' + name)
    if errors:
        raise SystemExit('\n'.join(errors))
    print('OK: %d files match the source.' % len(actual))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_mutually_exclusive_group()
    commands.add_argument('--check', type=Path, help='Compare a ZIP with the source')
    commands.add_argument('--check-dir', type=Path, help='Compare an unpacked release')
    args = parser.parse_args()
    files = release_files()
    if args.check_dir:
        root = args.check_dir.resolve()
        if not root.is_dir():
            raise SystemExit('Missing directory')
        actual = {p.relative_to(root).as_posix(): p.read_bytes()
                  for p in root.rglob('*') if p.is_file()
                  and p.relative_to(root).parts[0] != '_metadata'}
        compare(actual, files)
        return
    package = args.check
    if not package:
        version = json.loads(files['manifest.json'])['version']
        if not all(x.isdigit() for x in version.split('.')):
            raise ValueError('Invalid version')
        package = BASE / 'dist' / ('BiliFocus-' + version + '.zip')
        package.parent.mkdir(exist_ok=True)
        with ZipFile(package, 'w', compression=ZIP_STORED) as archive:
            for name, data in sorted(files.items()):
                entry = ZipInfo(name, date_time=(2026, 12, 30, 0, 0, 0))
                entry.create_system = 3
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, data)
    with ZipFile(package) as archive:
        if len(archive.namelist()) != len(set(archive.namelist())):
            raise SystemExit('Duplicate names in ZIP')
        if sum(i.file_size for i in archive.infolist()) > sum(map(len, files.values())):
            raise SystemExit('ZIP contents larger than expected')
        compare({n: archive.read(n) for n in archive.namelist()}, files)
    print(sha256(package.read_bytes()).hexdigest(), package.name)


if __name__ == '__main__':
    main()
