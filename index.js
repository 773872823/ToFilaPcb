import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'tofila-pcb-dsh'
export const inject = ['skills']

export function apply(ctx) {
  const pkgDir = dirname(fileURLToPath(import.meta.url))
  const skillsDir = join(pkgDir, 'skills')

  // 1) 注册随包 Skill（skills/<name>/SKILL.md，与 Claude Code 同格式）
  let entries = []
  try {
    entries = readdirSync(skillsDir, { withFileTypes: true })
  } catch (err) {
    console.log(`[tofila-pcb-dsh] skills dir not readable: ${err?.message}`)
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const file = join(skillsDir, entry.name, 'SKILL.md')
    let raw
    try {
      raw = readFileSync(file, 'utf8')
    } catch {
      continue
    }
    const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw)
    if (!m) continue
    const meta = {}
    for (const line of m[1].split(/\r?\n/)) {
      const kv = /^([A-Za-z][A-Za-z0-9-]*):\s*(.*)$/.exec(line.trim())
      if (kv) meta[kv[1]] = kv[2].replace(/^["']|["']$/g, '')
    }
    if (!meta.name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.name)) continue
    ctx.skills.register({
      name: meta.name,
      description: meta.description ?? '',
      source: 'runtime',
      content: m[2],
      invocation: { modelInvocable: true, userInvocable: true },
    })
    console.log(`[tofila-pcb-dsh] skill registered: ${meta.name}`)
  }
}
