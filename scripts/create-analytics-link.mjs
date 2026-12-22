// Run locally after rotating VISITOR_CONSOLE_SECRET and updating the local secret file.
import fs from 'node:fs/promises'
import {makeAccessKey} from './visitor-console.mjs'
const secret=(await fs.readFile('.env.visitor-password','utf8')).trim()
if(secret.length<32)throw Error('Local secret is missing or too short')
const url='https://socialworth-six.vercel.app/my-analytics#access='+makeAccessKey(secret)
const html='<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>Private Socialworth access</title><h1>My Socialworth analytics</h1><p>This private link grants access to your visitor counts. Keep this file private.</p><a rel="noreferrer" href="'+url+'">Open My Analytics</a>'
await fs.writeFile('.env.analytics-access.html',html,{mode:0o600})
await fs.chmod('.env.analytics-access.html',0o600)
console.log('Private access file created.')
