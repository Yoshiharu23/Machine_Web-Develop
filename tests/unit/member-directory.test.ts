import assert from 'node:assert/strict';
import {test} from 'node:test';
import sharp from 'sharp';
import {parseDirectory} from '../../src/features/profile/directory.ts';
import {normalizePhoto,MAX_PHOTO_BYTES} from '../../src/features/profile/photo.ts';
test('共有設定は権限項目・未知の共有項目・長文・不正リビジョンを拒否する',()=>{
 const value={listed:true,shared_fields:['bio'],bio:'  はじめまして  ',revision:1};
 assert.equal(parseDirectory(value)?.bio,'はじめまして');
 for(const invalid of [{...value,member_id:'x'},{...value,shared_fields:['email']},{...value,revision:-1},{...value,listed:'true'},{...value,bio:'あ'.repeat(501)}])assert.equal(parseDirectory(invalid),null);
});
test('写真はWebPに正規化しEXIFを除去する。不正画像・SVG・過大サイズを拒否する',async()=>{
 const original=await sharp({create:{width:600,height:400,channels:3,background:'#148'}}).jpeg().withExif({IFD0:{Copyright:'private'}}).toBuffer();
 const output=await normalizePhoto(original),metadata=await sharp(output).metadata();
 assert.equal(metadata.format,'webp');assert.ok(metadata.width!<=512);assert.equal(metadata.width,metadata.height);assert.equal(metadata.exif,undefined);
 for(const invalid of [Buffer.from('invalid'),Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>'),Buffer.alloc(MAX_PHOTO_BYTES+1)])await assert.rejects(()=>normalizePhoto(invalid));
});
