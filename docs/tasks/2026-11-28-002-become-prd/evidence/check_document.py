"""Check native editability, required content and current document records."""
from pathlib import Path
from zipfile import ZipFile
from lxml import etree
from docx import Document
from pypdf import PdfReader
import re
import json
import hashlib
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[4]
BASE = Path(__file__).resolve().parent
FILE = ROOT / 'artifacts/Become_Product_Design_v1.0_zh-CN.docx'
NS = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
report = {}
with ZipFile(FILE) as z:
    document = etree.fromstring(z.read('word/document.xml'))
    settings = etree.fromstring(z.read('word/settings.xml'))
    styles = etree.fromstring(z.read('word/styles.xml'))
    text = ''.join(document.itertext())
    assert len(re.findall('[\u4e00-\u9fff]', text)) > 6000
    assert not settings.findall('.//w:documentProtection', NS)
    assert not document.findall('.//w:drawing', NS)
    title_style = styles.find('.//w:style[@w:styleId="Title"]', NS)
    assert title_style is not None and not title_style.findall('.//w:pBdr', NS)
    assert not document.findall('.//w:pBdr', NS)
    assert not any(x in text for x in ['turn249', 'turn545', 'TODO', 'TBD', '/api/zhihu', '掌握度 87%'])

d = Document(FILE)
headings = [p.text for p in d.paragraphs if p.style.name == 'Heading 1']
assert len(headings) == 11, headings
assert len(d.tables) == 16
required = ['象征性自我完成', '能力错觉', '最小实践', '主动输出', '持续反馈',
            '自愿', '探索 Explore', '实践 Studio', '成长 Growth',
            'Guided', 'Independent', 'Retained', 'Planner', 'Tutor', 'Evaluator', 'Matcher',
            'LearningSession', 'SourceQuestion', 'RecallRecord', 'Contribution', 'FeedbackRecord',
            '待验证', '降级', '无匹配', '超时', '拒绝授权', '修订', '真实时间',
            '验收', '路演', '风险', '共识', '设计建议', '微实践']
for term in required:
    assert term in text, term
report['native_editability'] = {'paragraphs': len(d.paragraphs), 'tables': len(d.tables),
    'protection': False, 'body_images': 0, 'chinese_characters': len(re.findall('[\u4e00-\u9fff]',text))}
report['headings'] = headings
report['coverage_terms'] = len(required)

pdf = BASE / 'render-final/Become_Product_Design_v1.0_zh-CN.pdf'
reader = PdfReader(pdf)
assert len(reader.pages) == 11, f'Unexpected pagination: {len(reader.pages)}'
report['pages'] = []
for i, page in enumerate(reader.pages, 1):
    extracted = page.extract_text()
    png = BASE / f'render-final/page-{i}.png'
    assert png.is_file()
    assert len(extracted) > 500
    if i == 1:
        assert '象征性自我完成' in extracted and 'Become' in extracted
    else:
        assert headings[i-1] in extracted.replace('\n', ''), (i, extracted[:100])
    report['pages'].append({'page':i, 'characters':len(extracted), 'png':png.name})

links = 0
for md in ROOT.rglob('*.md'):
    body = re.sub(r'(```|~~~).*?\1', '', md.read_text(), flags=re.S)
    for target in re.findall(r'\[[^\]]+\]\(([^)\n]+)\)', body):
        parsed = urlsplit(target.strip('<>'))
        if not parsed.scheme and parsed.path:
            assert (md.parent / unquote(parsed.path)).exists(), (md, target)
            links += 1
report['valid_local_markdown_links'] = links
report['sha256'] = hashlib.sha256(FILE.read_bytes()).hexdigest()
report['file_bytes'] = FILE.stat().st_size
report['limits'] = 'Structural checks and author visual/source review only. No product or external integration testing.'
(BASE/'document-check.json').write_text(json.dumps(report, ensure_ascii=True, indent=2)+'\n')
print(f'PASS: editable DOCX; {len(d.tables)} native tables; {len(headings)} sections; {len(reader.pages)} rendered pages.')
print(f'PASS: {len(required)} coverage terms, readable Chinese PDF extraction, {links} local Markdown links, no title rule.')
print(f'SHA256: {report["sha256"]}')
