const roster=[
 [7,'curls',0x211923,0xae5f3d,1,1,1,false],
 [4,'shaved',0x291716,0x75402f,1.1,1.05,1.09,true],
 [11,'sweep',0xebae54,0xe3a074,.93,.98,.96,false],
 [1,'crop',0x382626,0xbd7552,1.12,1.067,1.07,true],
 [3,'bun',0x251c22,0xda9062,.95,.972,.93,false],
 [2,'afro',0x25171c,0x653728,1,.96,1,false],
 [5,'sweep',0x873c24,0xe4a777,1.09,1.05,1.06,true],
 [6,'crop',0x15151a,0xc77752,.93,.975,.99,false],
 [8,'curls',0x693420,0x844b32,.99,.95,.95,true],
 [9,'bun',0x342020,0xbb6844,1.06,1.027,1.02,true],
 [10,'afro',0x231b1c,0x8c492d,.97,.97,1,false]
].map(([number,style,hair,skin,build,height,face,beard])=>({
 number,style,hair,skin,build,height,face,beard,phase:number*2.39,kit:number===1?0xffb529:0xfff5dc
}))
function configure(list){
 const base=roster.slice()
 roster.length=0
 list.forEach((entry,i)=>{
 const template=base.find(o=>o.number===entry.number)||base[(entry.number-1)%base.length]
 roster.push({...template,phase:entry.number*2.39,...entry})
 })
}
