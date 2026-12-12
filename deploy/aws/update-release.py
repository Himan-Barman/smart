#!/usr/bin/env python3
"""Pull only published, immutable releases from the configured public GitHub repository."""
import hashlib, json, os, pathlib, re, subprocess, tempfile, urllib.request
ROOT = pathlib.Path('/opt/smart-campus')
REPO = 'Himan-Barman/smart'
def fetch(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'smart-campus-deployer', 'Accept': 'application/vnd.github+json'}), timeout=60)
with fetch(f'https://api.github.com/repos/{REPO}/releases/latest') as response:
    release = json.load(response)
match = re.fullmatch(r'aws-([0-9a-f]{40})', release['tag_name'])
if not match or release['draft'] or release['prerelease']:
    raise SystemExit('Latest release is not a production release.')
sha = match.group(1)
current = ROOT / 'current-release'
if current.exists() and current.read_text().strip() == sha:
    raise SystemExit(0)
assets = {item['name']: item['browser_download_url'] for item in release['assets']}
with tempfile.TemporaryDirectory(dir=ROOT) as work:
    image = pathlib.Path(work) / 'smart-campus-image.tar.gz'
    with fetch(assets['SHA256SUMS']) as response:
        checksum = response.read().decode().split()[0]
    if not re.fullmatch(r'[0-9a-f]{64}', checksum): raise SystemExit('Invalid image checksum')
    digest = hashlib.sha256()
    with fetch(assets[image.name]) as response, image.open('wb') as output:
        while chunk := response.read(1024 * 1024):
            output.write(chunk); digest.update(chunk)
    if digest.hexdigest() != checksum: raise SystemExit('Image checksum mismatch; deployment stopped')
    subprocess.run(['docker', 'load', '-i', str(image)], check=True)
    subprocess.run(['/opt/smart-campus/deploy.sh', sha], check=True)
