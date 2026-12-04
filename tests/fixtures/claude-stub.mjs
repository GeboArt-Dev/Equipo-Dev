// Simulated `claude` CLI used by installer tests. State lives in the JSON file named by CLAUDE_STUB_STATE.
import fs from 'node:fs'
import path from 'node:path'

const stateFile = process.env.CLAUDE_STUB_STATE
const state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : { markets: [], plugins: [], calls: [] }
const args = process.argv.slice(2)
const save = () => fs.writeFileSync(stateFile, JSON.stringify(state, null, 2))
const catalog = dir => JSON.parse(fs.readFileSync(path.join(dir, '.claude-plugin', 'marketplace.json'), 'utf8'))
const out = value => process.stdout.write(typeof value === 'string' ? value + '\n' : JSON.stringify(value) + '\n')
const fail = message => { process.stderr.write(message + '\n'); state.calls.push(args.join(' ') + ' [fail]'); save(); process.exit(1) }

state.calls.push(args.join(' '))
const [a, b, c] = args
if (a === '--version') out('2.1.0 (stub)')
else if (a === 'plugin' && b === 'validate') { if (!fs.existsSync(path.join(c, '.claude-plugin', 'marketplace.json'))) fail('invalid marketplace'); out('ok') }
else if (a === 'plugin' && b === 'marketplace' && c === 'list') out(state.markets)
else if (a === 'plugin' && b === 'marketplace' && c === 'add') {
  const dir = args[3]
  if (process.env.CLAUDE_STUB_FAIL_ADD && dir.includes(process.env.CLAUDE_STUB_FAIL_ADD)) fail('simulated add failure')
  state.markets.push({ name: catalog(dir).name, source: { source: 'directory', path: dir } })
  out('added')
} else if (a === 'plugin' && b === 'marketplace' && c === 'remove') {
  state.markets = state.markets.filter(m => m.name !== args[3])
  state.plugins = state.plugins.filter(p => !p.id.endsWith('@' + args[3]))
  out('removed')
} else if (a === 'plugin' && b === 'marketplace' && c === 'update') out('updated')
else if (a === 'plugin' && b === 'list') out(state.plugins)
else if (a === 'plugin' && (b === 'install' || b === 'update')) {
  const [name, market] = c.split('@')
  const entry = state.markets.find(m => m.name === market)
  if (!entry) fail('unknown marketplace')
  const version = catalog(entry.source.path).plugins.find(p => p.name === name).version
  const existing = state.plugins.find(p => p.id === c && p.scope === 'user')
  if (existing) existing.version = version
  else state.plugins.push({ id: c, version, scope: 'user', enabled: true })
  out('done')
} else fail('unsupported stub command: ' + args.join(' '))
save()
