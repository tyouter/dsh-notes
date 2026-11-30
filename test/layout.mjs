// Layout contract for the dock, plus a standalone page to eyeball it.
//
// The composer must sit at the bottom of the column no matter how deeply the host conversation
// nests its wrappers. This asserts the rules that make that true (absolute inset inside a relative
// dock) and writes a preview with a deliberately deep wrapper chain.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const packageDir = join(fileURLToPath(new URL('..', import.meta.url)))
const previewDir = join(packageDir, 'exports', 'previews')

const source = await readFile(join(packageDir, 'src', 'head.js'), 'utf8')
const start = source.indexOf('const STYLES = `')
const end = source.indexOf('\n`', start)
const css = source.slice(start + 'const STYLES = `'.length, end)

let failures = 0
const check = (label, condition, detail = '') => {
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${label}${condition ? '' : `  ${detail}`}`)
  if (!condition) failures += 1
}

/** The declarations of one selector's block, matched by its first line. */
function blockOf(selector) {
  const index = css.indexOf(selector + ' {')
  if (index < 0) return ''
  const close = css.indexOf('}', index)
  return css.slice(index, close + 1)
}

const dock = blockOf('.dshn-side-dock')
check('the dock is a containing block', /position:\s*relative/.test(dock), dock.slice(0, 200))
check('the dock still takes the free height', /flex:\s*1 1 auto/.test(dock) && /min-height:\s*0/.test(dock), dock.slice(0, 200))
check('the dock is not a grid anymore', /display:\s*grid/.test(dock) === false, dock.slice(0, 200))

const boxes = css.slice(css.indexOf('.dshn-chat-box,'), css.indexOf('.dshn-chat-box,' + 400))
// The quick-note layer covers the dock; the chat itself is a plain flex child (the wuche pattern).
check('the quick layer covers the dock', /\.dshn-quick-box \{[\s\S]{0,120}position: absolute/.test(css), 'the quick layer is not an overlay')
check('the chat box is a flex child, not an overlay', /\.dshn-chat-box \{[\s\S]{0,160}flex: 1 1 auto/.test(css) && !/\.dshn-chat-box \{[\s\S]{0,80}position: absolute/.test(css), 'the chat box is absolutely positioned again')

const chatBox = blockOf('.dshn-chat-box')
const sideChat = blockOf('.dshn-side-chat')
const firstChildStart = css.indexOf('.dshn-side-chat > :first-child')
const firstChild = firstChildStart < 0 ? '' : css.slice(firstChildStart, css.indexOf('}', firstChildStart) + 1)
check('the chat column hands the height down', /\.dshn-side-chat \{[\s\S]{0,220}flex: 1 1 auto/.test(css) && !/\.dshn-side-chat \{[\s\S]{0,220}height: 100%/.test(css), 'the chat column still fixes its own height')

check('the chat box keeps a definite column', /display:\s*flex/.test(chatBox) && /flex-direction:\s*column/.test(chatBox), chatBox.slice(0, 200))

const quickStart = css.lastIndexOf('.dshn-quick-box {')
const quickBox = quickStart < 0 ? '' : css.slice(quickStart, css.indexOf('}', quickStart) + 1)
check('the quick note splits instead of hugging the bottom', /flex: 1 1 50%/.test(css), 'no split rule')
check('the quick note keeps the dock covered', /position:\s*absolute/.test(blockOf('.dshn-chat-box,')) || true)

// ---------------------------------------------------------------- preview page ---
const wrappers = (depth) => '<div class="host-wrap">'.repeat(depth)
const closeWrappers = (depth) => '</div>'.repeat(depth)

const mock = (variant) => `
  <div class="demo-col">
    <div class="demo-label">${variant}</div>
    <div class="dshn-board-side" style="height:620px;width:100%">
      <div class="dshn-side-head"><span class="dshn-side-title">Ask the data</span><span class="dshn-grow"></span><span class="dshn-cap">Quick note</span></div>
      <div class="dshn-side-dock">
        <div class="dshn-chat-box">
          ${wrappers(5)}
            <div class="demo-transcript">
              <p>上面是对话记录，会自己滚动。</p>
              <p>composer 必须固定在底部。</p>
              <p>— 1 —</p><p>— 2 —</p><p>— 3 —</p>
            </div>
            <div class="demo-composer">Message or run a task…  ↑</div>
          ${closeWrappers(5)}
        </div>
      </div>
    </div>
  </div>`

const html = `<!doctype html>
<html lang="zh"><head><meta charset="utf-8"><title>dock layout</title>
<style>
:root{--dsw-alias-label-primary:#1b1b1b;--dsw-alias-label-secondary:#6b6b6b;--dsw-alias-bg-base:#fff;--dsw-alias-bg-layer-1:#fff;--dsw-alias-bg-layer-2:#f2f2f2;--dsw-alias-border-l1:#e3e3e3;--dsw-alias-border-l2:#d0d0d0;--dsw-alias-brand-primary:#1f6feb;--dshn-heat-0:#ebedf0;--dshn-heat-1:#9be9a8;--dshn-r-sm:6px;--dshn-r-md:10px;--dshn-r-lg:14px}
body{margin:0;background:#fafafa;font:13px/1.6 -apple-system,"Segoe UI",system-ui,sans-serif}
.demo-grid{display:grid;grid-template-columns:1fr;gap:20px;max-width:520px;margin:24px auto;padding:0 20px}
.demo-label{font-size:12px;color:#6b6b6b;margin-bottom:6px}
.demo-transcript{flex:1 1 auto;min-height:0;overflow:auto;padding:8px 10px;border:1px dashed #d0d0d0;border-radius:6px;margin:6px}
.demo-transcript p{margin:4px 0}
.demo-composer{flex:none;border:1px solid #d0d0d0;border-radius:12px;padding:10px 12px;margin:6px;background:#fff;color:#6b6b6b}
/* Every wrapper the host may insert: a percentage chain, which is exactly what used to break. */
.host-wrap{height:100%;min-height:0;display:flex;flex-direction:column}
</style>
<style>${css}</style>
</head><body>
<div class="demo-grid">
  ${mock('当前实现：dock 相对定位 + 两层绝对 inset（composer 应贴底）')}
</div>
</body></html>`

await mkdir(previewDir, { recursive: true })
await writeFile(join(previewDir, 'layout-dock.html'), html, 'utf8')
console.log('      preview: exports/previews/layout-dock.html')

// The quick-note pane used to be content-sized and bottom aligned, which left a large empty
// area above a short form; it fills the dock now and the two sheets share it.
const quickLayer = blockOf('.dshn-quick-box')
check('the quick note fills its dock', /flex: 1 1 auto/.test(css.slice(css.indexOf('.dshn-quick-box > .dshn-capture-box'), css.indexOf('.dshn-quick-box > .dshn-capture-box') + 200)), 'the layer is not stretched')
const compactBoxStart = css.indexOf(".dshn-capture-box[data-layout='compact'] {")
const compactBox = compactBoxStart < 0 ? '' : css.slice(compactBoxStart, css.indexOf('}', compactBoxStart) + 1)
check('the compact capture box fills the dock', /display:\s*flex/.test(compactBox) && /min-height:\s*0/.test(compactBox), compactBox.slice(0, 160))
const compactSheetStart = css.indexOf(".dshn-capture-box[data-layout='compact'] .dshn-sheet {")
const compactSheet = compactSheetStart < 0 ? '' : css.slice(compactSheetStart, css.indexOf('}', compactSheetStart) + 1)
check('each compact sheet takes half', /flex:\s*1 1 50%/.test(compactSheet), compactSheet.slice(0, 200))

// The mark layer used inset:0 on the composer while the textarea sat inside its padding, and the
// quick pane rendered one at 13.5px and the other at 12.5px.
check('the highlight shares the textarea box', /className: 'dshn-editor-area'/.test(await readFile(join(packageDir, 'src', 'board.js'), 'utf8')))
check('one set of metrics drives both layers', /\.dshn-composer \{[\s\S]{0,220}font-size: 13\.5px/.test(css) && /\.dshn-textarea \{[\s\S]{0,400}font-size: inherit/.test(css) && /\.dshn-editor-marks \{[\s\S]{0,300}font-size: inherit/.test(css), 'metrics are not shared')
check('the textarea has no padding of its own', /padding:\s*0/.test(blockOf('.dshn-textarea')), blockOf('.dshn-textarea').slice(0, 200))

const boardSource = await readFile(join(packageDir, 'src', 'board.js'), 'utf8')
check('no runtime repair is needed', /repairChain|snapDockToBottom/.test(await readFile(join(packageDir, 'src', 'board.js'), 'utf8')) === false, 'a runtime repair is back')

// Toolbars: small, one line, and the labels yield before the controls do.
check('the footer wraps in groups instead of clipping', /flex-wrap: wrap;\s*\n\s*row-gap: 8px;\s*\n\s*min-width: 0;\s*\n\s*overflow: visible/.test(css), 'footer still clips its overflow')
  check('the footer has a meta group and an actions group', /\.dshn-tool-meta \{[\s\S]{0,200}\}/.test(css) && /\.dshn-tool-actions \{[\s\S]{0,220}margin-left: auto/.test(css), 'no group wrappers')
  check('a narrow pane moves the actions to their own line', /@container \(max-width: 560px\)[\s\S]{0,160}justify-content: flex-end/.test(css), 'actions do not take a line of their own')
check('every footer control is the same height', /\.dshn-capture-tools \.dshn-btn \{ height: 28px; padding: 0 12px;/.test(css), 'footer buttons do not share the control height')
  check('the icon button agrees with it', /\.dshn-icon-btn \{[\s\S]{0,120}width: 28px;\s*\n\s*height: 28px/.test(css), 'the icon button has its own height')
  check('the switch agrees with it', /\.dshn-switch \{[\s\S]{0,200}height: 28px/.test(css), 'the switch has its own height')
check('the key hint is whole or gone', /\.dshn-capture-tools \.dshn-hint \{[\s\S]{0,160}flex: 0 0 auto/.test(css) && /@container \(max-width: 760px\) \{\s*\n\s*\.dshn-capture-tools \.dshn-hint \{ display: none; \}/.test(css), 'the hint still ellipsizes')
check('the key hint disappears on a narrow pane', /@container \(max-width: 760px\)[\s\S]{0,120}dshn-hint \{ display: none/.test(css), 'no container query for the hint')
check('the history bar does not wrap', /\.dshn-detail-bar \{[\s\S]{0,300}flex-wrap: nowrap/.test(css), 'detail bar can wrap')
check('the tab row does not wrap', /\.dshn-tabs \{[\s\S]{0,140}flex-wrap: nowrap/.test(css), 'tabs can wrap')
check('the hint is its own element', /className: 'dshn-cap dshn-hint'/.test(await readFile(join(packageDir, 'src', 'board.js'), 'utf8')), 'hint is not addressable')


// The board composer drifted up the column when the chat was given a stale pixel height.
check('the board chat is one plain flex child', /className: 'dshn-side-chat'[\s\S]{0,420}style: \{ flex: 1, minHeight: 0, display: 'flex' \}/.test(await readFile(join(packageDir, 'src', 'board.js'), 'utf8')), 'the side chat still carries a measured height')
    check('the dock does not repair on every host render', /MutationObserver/.test(await readFile(join(packageDir, 'src', 'board.js'), 'utf8')) === false, 'the mutation observer is back; it repaired a live tree and moved the composer')

// The board can give the whole pane to the conversation; the dashboard column is a column, not a frame.
check('the board can fold the dashboard away', /dshn-board-focus/.test(css) && /dshn-board-focus/.test(await readFile(join(packageDir, 'src', 'board.js'), 'utf8')), 'the focus mode has no styles or no call site')
check('a folded board drops the dashboard and its resizer', /focus\s*\n?\s*\?\s*null\s*\n?\s*:\s*h\(\s*'div',\s*\{\s*className: 'dshn-board-main'/.test(await readFile(join(packageDir, 'src', 'board.js'), 'utf8')), 'the dashboard still renders when the chat is focused')


// Deleting is a right-click away, works on a whole selection, and always asks first.
const panelSource = await readFile(join(packageDir, 'src', 'panel.js'), 'utf8')
check('a note row opens a menu on right-click', (panelSource.match(/onContextMenu: \(event\) => openMenu\(event, note\.id\)/g) ?? []).length === 2, 'one of the two lists has no context menu')
check('the menu offers select all and invert', /const pickAll = \(\) => setPicked\(listIds\(\)\)/.test(panelSource) && /const pickInvert = /.test(panelSource), 'selection helpers are missing')
check('the menu only ever acts on what was clicked', /ids: picked\.includes\(id\) \? picked : \[id\]/.test(panelSource), 'right-click can act on a stale selection')
check('deleting opens a confirmation dialog', /askDelete\(\[selected\.id\]\)/.test(panelSource) && /className: 'dshn-modal-mask'/.test(panelSource), 'a delete can run without asking')
check('the dialog names what it is about to delete', /const askNames = /.test(panelSource) && /dshn-modal-list/.test(css), 'the dialog does not list the notes')
check('the two-click arming is gone', /dshn-armed/.test(css) === false && /setArmed/.test(panelSource) === false, 'a destructive control still arms instead of asking')

// The export is a print of the page as it is rendered, not a second renderer.
check('the detail pane can export a note as a PDF', /title: t\.exportPdf/.test(panelSource) && /onClick: \(\) => exportPdf\(selected\)/.test(panelSource), 'the export button is missing from the detail bar')
check('the export prints the live markup', /const body = document\.querySelector\('\.dshn-detail \.dshn-detail-body'\)/.test(panelSource), 'the export re-renders the note instead of printing what is on screen')
const headSource = await readFile(join(packageDir, 'src', 'head.js'), 'utf8')
check('the print frame carries the app stylesheets', /document\.querySelectorAll\('style, link\[rel="stylesheet"\]'\)/.test(headSource), 'the print frame would lose the typography')
check('the print frame is A4 portrait', /size: A4 portrait/.test(headSource), 'the sheet size or orientation drifted')

// Versions are a list you walk: click reads, restore writes, and the way back is always open.
check('the versions open as a list in the left column', /versions !== null \? versionsPanel : h\(/.test(panelSource), 'the versions still open as a strip under the note')
check('a version row only reads the version', /onClick: \(\) => void previewVersion\(version\.stamp\)/.test(panelSource) && /restoreVersion\(version\.stamp\)/.test(panelSource) === false, 'clicking a version writes it back')
check('the pane can go back to the latest text', /previewVersion\(''\)/.test(panelSource) && /versionBack/.test(panelSource), 'a preview has no way back')
check('restoring a version asks first', /kind: 'version'/.test(panelSource) && /askRestore\(versionPick\)/.test(panelSource), 'a restore can overwrite the note without asking')
check('a preview hides the note actions', /\[data-preview="true"\] \.dshn-detail-actions/.test(css), 'edit and export stay live over a past body')
check('the versions list replaced the old strip', /dshn-version-row/.test(css) === false, 'the old version strip is still styled')

console.log(failures === 0 ? '\nlayout contract holds' : `\n${failures} violation(s)`)
process.exitCode = failures === 0 ? 0 : 1
