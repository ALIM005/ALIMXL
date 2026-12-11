
import {evaluateFormulaCore} from '../../lib/formula-core.mjs';
import {evaluateSpillFunction,isSpillFunction} from '../../lib/spill-functions.mjs';
export function makeSheet(cells){
  const colNum=(s)=>[...s].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0);
  const colStr=(n)=>{let s='';while(n>0){s=String.fromCharCode(65+(n-1)%26)+s;n=Math.floor((n-1)/26)}return s};
  const getCell=(k)=>{const key=String(k).replace(/\$/g,'').toUpperCase();return key in cells?cells[key]:""};
  const expandRange=(r)=>{const m=/^\$?([A-Z]+)\$?(\d+):\$?([A-Z]+)\$?(\d+)$/i.exec(r.replace(/\$/g,''));if(!m)return [getCell(r)];const out=[];for(let row=+m[2];row<=+m[4];row++)for(let c=colNum(m[1].toUpperCase());c<=colNum(m[3].toUpperCase());c++)out.push(getCell(colStr(c)+row));return out};
  const ctx={getCell,expandRange};
  const getValue=(e)=>evaluateFormulaCore('='+e,ctx);
  const getGrid=(e)=>{const m=/^\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/i.exec(e.trim());
    if(m){const c1=colNum(m[1].toUpperCase()),r1=+m[2],c2=m[3]?colNum(m[3].toUpperCase()):c1,r2=m[4]?+m[4]:r1;const g=[];for(let r=r1;r<=r2;r++){const row=[];for(let c=c1;c<=c2;c++)row.push(getCell(colStr(c)+r));g.push(row)}return g}
    const v=getValue(e);if(typeof v==='string'&&v.startsWith('#'))throw new Error(v);return [[v]]};
  const context={getGrid,getValue,getArrayOrExpression:getGrid};
  const split=(s)=>{const out=[];let d=0,q=null,st=0;for(let i=0;i<s.length;i++){const ch=s[i];if(q){if(ch===q)q=null;continue}if(ch==='"'||ch==="'")q=ch;else if(ch==='(')d++;else if(ch===')')d--;else if(ch===','&&d===0){out.push(s.slice(st,i).trim());st=i+1}}out.push(s.slice(st).trim());return out};
  const run=(formula)=>{const m=/^=\s*([A-Za-z.]+)\((.*)\)$/.exec(formula);const name=m[1].toUpperCase();const r=evaluateSpillFunction(name,split(m[2]),context);
    if(typeof r==='string')return r; if(r&&r.kind==='scalar')return r.value; return r.values};
  return {run,getValue,context};
}
