import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {importCatalog} from './index.mjs'
const read=name=>readFileSync(new URL(name,import.meta.url))
function auditHashes(){
 const hashes={
  'index.html':'a2b101218314ad1641fb070149f3fd1b9b5f9ed999564b6282ea3fe0dfe9950e',
  'plan.csv':'f83742be48b4c202f2654de6363036da76e76075b44ac6a3e7059a3021c98603',
  'README.md':'941467521570e6afc21a16248633a45ee0345ca9098852c0ef061ca59c33b16e',
  'verify.py':'911db4c083b37ca7261003c945c4397e4dc51365702ab438d02b9f85a235554d'
 }
 for(const [name,hash] of Object.entries(hashes))
  assert.equal(createHash('sha256').update(read('../source-backup/original/'+name)).digest('hex'),hash)
}


auditHashes()
assert.deepEqual(importCatalog(), JSON.parse(readFileSync(new URL('catalog.json',import.meta.url),'utf8')))
