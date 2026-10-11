'use client';
import Image from 'next/image';
import { useState } from 'react';
import styles from './directory.module.css';
export function MemberAvatar({id,name,hasPhoto,version=0}:{id:string;name:string;hasPhoto:boolean;version?:number}) {
 const [failed,setFailed]=useState(false);
 return <div className={styles.avatar}>{hasPhoto && !failed ? <Image unoptimized src={`/api/members/${id}/photo?v=${version}`} alt={`${name}のプロフィール写真`} width={96} height={96} onError={()=>setFailed(true)}/> : <span role="img" aria-label="写真なし">{Array.from(name)[0] || 'M'}</span>}</div>;
}
