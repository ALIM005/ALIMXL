const fs=require('fs');
exports.patch=(file,pairs)=>{
  const raw=fs.readFileSync(file,'utf8');
  const crlf=raw.includes('\r\n');
  let s=crlf?raw.replace(/\r\n/g,'\n'):raw;
  pairs.forEach(([a,b],i)=>{
    const n=s.split(a).length-1;
    if(n!==1){console.error('STOP: pattern #'+(i+1)+' matched '+n+' times. File untouched.');process.exit(1);}
    s=s.replace(a,()=>b);
  });
  fs.writeFileSync(file,crlf?s.replace(/\n/g,'\r\n'):s);
  console.log('OK',file,pairs.length,'changes');
};
