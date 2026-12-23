"""在临时目录验收待发布的压缩包。只生成本地产物，不上传或修改 Git。"""
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
BUILD = DIST / 'OmniSearch'


def run(*args):
    print('>', *args, flush=True)
    subprocess.run(args, cwd=ROOT, check=True)


def payload():
    manifest = json.loads((ROOT / 'extension/manifest.json').read_text(encoding='utf-8'))
    if manifest['name'] != 'OmniSearch' or not re.fullmatch(r'\d+\.\d+\.\d+', manifest['version']):
        raise ValueError('请检查扩展名称和版本号')
    names = {'manifest.json', 'options.html', 'icon-license.txt', 'gate.js', 'content.js',
             'options.js', 'worker.js', *manifest['icons'].values()}
    sites = json.loads((ROOT / 'assets/sites.json').read_text(encoding='utf-8'))
    names.update('sites/' + site['file'] for site in sites.values())
    actual = set()
    for path in BUILD.rglob('*'):
        if path.is_symlink():
            raise ValueError(f'不允许符号链接 {path}')
        if path.is_file():
            actual.add(path.relative_to(BUILD).as_posix())
    if names != actual:
        raise ValueError(f'安装文件与清单不符 {sorted(names ^ actual)}')
    if json.loads((BUILD / 'manifest.json').read_text(encoding='utf-8')) != manifest:
        raise ValueError('构建的 manifest.json 与源码不符')
    return manifest['version'], {name: (BUILD / name).read_bytes() for name in sorted(names)}


def pack(path, files):
    # 固定时间、路径顺序和文件模式，避免本地构建时间影响校验值。
    with ZipFile(path, 'w') as archive:
        for name in sorted(files):
            entry = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, files[name], compress_type=ZIP_DEFLATED, compresslevel=9)


def verify(path, files, destination=None):
    with ZipFile(path) as archive:
        if archive.namelist() != sorted(files):
            raise ValueError('压缩包存在缺失、多余或重复文件')
        for name, content in files.items():
            if archive.read(name) != content:
                raise ValueError(f'压缩包内容不一致 {name}')
        if destination:
            archive.extractall(destination)


def main():
    if not __debug__ or os.environ.get('PYTHONOPTIMIZE'):
        raise RuntimeError('发布测试需要启用 Python 断言')
    run('node', 'build.cjs')
    run('node', 'build.cjs', '--check')
    version, files = payload()
    notes = ROOT / 'docs/releases' / f'v{version}.md'
    filename = f'OmniSearch-{version}.zip'
    if filename not in notes.read_text(encoding='utf-8') or filename not in (ROOT / 'README.md').read_text(encoding='utf-8'):
        raise ValueError('请同步更新 README 和发布说明中的文件名')
    tests = sorted(path.relative_to(ROOT).as_posix() for path in (ROOT / 'tests').glob('*.test.cjs'))
    if not tests:
        raise ValueError('没有找到单元测试')
    run('node', '--test', *tests)
    with TemporaryDirectory(dir=DIST, prefix='release-') as staging:
        folder = Path(staging)
        package = folder / filename
        pack(package, files)
        unpacked = folder / 'unpacked'
        verify(package, files, unpacked)
        run(sys.executable, '-X', 'utf8', 'tests/extension.py', '--extension', str(unpacked))
        run(sys.executable, '-X', 'utf8', 'tests/browser.py', 'chromium', 'msedge')
        # 防止测试期间源码、产物或待发布 ZIP 发生变化。
        run('node', 'build.cjs', '--check')
        verify(package, payload()[1])
        checksum = hashlib.sha256(package.read_bytes()).hexdigest()
        digest = folder / (filename + '.sha256')
        digest.write_text(f'{checksum}  {filename}\n', encoding='ascii', newline='\n')
        for artifact in (package, digest):
            target = DIST / artifact.name
            if target.exists() and target.read_bytes() != artifact.read_bytes():
                raise FileExistsError(f'已存在不同的 {target}，请核对版本并先移走旧产物')
        package.replace(DIST / filename)
        digest.replace(DIST / digest.name)
        print(f'PASS {len(files)} files | {DIST / filename} | SHA-256 {checksum}')
        print(f'发布说明 {notes}')


if __name__ == '__main__':
    main()
