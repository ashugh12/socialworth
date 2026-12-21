import {createAvatar} from '@dicebear/core'
import * as adventurer from '@dicebear/adventurer'
import * as bottts from '@dicebear/bottts'
import * as pixelArt from '@dicebear/pixel-art'
export function originalAvatar(prompt, seed){
 const style=/pixel|8.bit|retro game/i.test(prompt)?pixelArt:/robot|android|bot|mech|robotic/i.test(prompt)?bottts:adventurer
 return createAvatar(style,{seed:[prompt+' '+seed],scale:89,radius:0,backgroundType:[],size:640}).toDataUri()
}
