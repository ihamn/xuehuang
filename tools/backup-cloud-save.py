"""Back up the complete native BeyondLocal directory to the retained D: drive.

Reads game files only. Every archived file is verified against its SHA-256,
then the source is checked again to detect concurrent editor writes.
"""
import hashlib
import json
import os
from pathlib import Path
from datetime import datetime, timezone, timedelta
import zipfile

source=Path(os.environ['USERPROFILE'])/'AppData/LocalLow/miHoYo/原神/BeyondLocal'
destination=Path('D:/千星存档备份')
if not source.is_dir():raise SystemExit('Native BeyondLocal save directory was not found')
destination.mkdir(parents=True,exist_ok=True)
now=datetime.now(timezone(timedelta(hours=8)))
stamp=now.strftime('%Y-%m-%d_%H-%M-%S_%f')
archive=destination/('千星完整存档_'+stamp+'.zip')
records=[]
with zipfile.ZipFile(archive,'x',compression=zipfile.ZIP_DEFLATED) as backup:
    for file in sorted(source.rglob('*')):
        if not file.is_file():continue
        before=file.stat();data=file.read_bytes();after=file.stat()
        if (before.st_size,before.st_mtime_ns)!=(after.st_size,after.st_mtime_ns):
            raise RuntimeError('Game file changed during backup; save and retry')
        name='BeyondLocal/'+file.relative_to(source).as_posix()
        info=zipfile.ZipInfo(name,datetime.fromtimestamp(after.st_mtime).timetuple()[:6])
        info.compress_type=zipfile.ZIP_DEFLATED
        backup.writestr(info,data)
        records.append(dict(path=name,bytes=len(data),sha256=hashlib.sha256(data).hexdigest()))
with zipfile.ZipFile(archive) as backup:
    if backup.testzip() is not None:raise RuntimeError('ZIP integrity check failed')
    for record in records:
        if hashlib.sha256(backup.read(record['path'])).hexdigest()!=record['sha256']:
            raise RuntimeError('Archived file checksum mismatch')
for record in records:
    original=source/record['path'].removeprefix('BeyondLocal/')
    if hashlib.sha256(original.read_bytes()).hexdigest()!=record['sha256']:
        raise RuntimeError('Editor changed the save during backup; save and retry')
if {p.relative_to(source).as_posix() for p in source.rglob('*') if p.is_file()}!={r['path'].removeprefix('BeyondLocal/') for r in records}:
    raise RuntimeError('Save file list changed during backup; save and retry')
manifest=dict(created=now.isoformat(),archive=archive.name,verified=True,
              sourceModified=False,fileCount=len(records),sourceBytes=sum(r['bytes'] for r in records),
              archiveSha256=hashlib.sha256(archive.read_bytes()).hexdigest(),files=records)
archive.with_suffix('.manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
(destination/'最新备份.json').write_text(json.dumps({k:v for k,v in manifest.items() if k!='files'},ensure_ascii=False,indent=2),encoding='utf8')
(destination/'恢复说明.txt').write_text('''千星云电脑存档备份（D 盘）

本目录的“千星完整存档_日期时间.zip”包含完整 BeyondLocal 目录，
包括关卡 .gil、分片、设置、外部 Lua 文件及导入导出资产。
同名 manifest.json 是逐文件校验清单；最新备份.json 指向最近一次成功备份。

恢复方法：
1. 关闭原神与千星编辑器，避免运行中的旧数据覆盖恢复结果。
2. 解压最近一次 verified=true 的完整存档 ZIP。
3. 在资源管理器地址栏输入：
   %USERPROFILE%\\AppData\\LocalLow\\miHoYo\\原神\\
4. 如果那里已有 BeyondLocal，先改名留作恢复前备份。
5. 把 ZIP 解压出的 BeyondLocal 文件夹复制到该目录下。
6. 启动游戏，使用原账号进入千星检查关卡与节点图。

本备份工具不会自动恢复、删除或覆盖 C 盘存档。
它保留备份时已经落盘的内容；编辑器中未保存的修改不在备份内。
不是自动定时备份。今后保存关卡后可再次运行：
python D:\\moniji\\tools\\backup-cloud-save.py
''',encoding='utf8')
print(json.dumps(dict(archive=str(archive),verified=True,files=len(records),bytes=archive.stat().st_size,
                      sourceBytes=manifest['sourceBytes'],sourceModified=False),ensure_ascii=True))
