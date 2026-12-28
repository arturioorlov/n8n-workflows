const test = require('node:test');
const assert = require('node:assert/strict');
const graph = require('./workflow.json');
const params = name => graph.nodes.find(n => n.name === name).parameters;
function run(name, input, refs = {}, binary = {}) {
  const fn = new Function('$json', '$', '$input', '$binary', params(name).jsCode);
  const item = {json:input, binary};
  return fn(input, key => ({item:{json:refs[key]}, first:() => ({json:refs[key]})}), {item}, binary)?.json;
}
const completion = obj => ({choices:[{finish_reason:'stop',message:{content:JSON.stringify(obj)}}]});


const mail=run('Mailbox settings',{id:'m',threadId:'t',subject:'Question',text:'Demo?',from:{value:[{address:'visitor@example.org'}]}});
test('default mailbox actions are off and uncertain mail gets reviewed',()=>{
  for(const key of ['notify','label','saveDrafts','readOther']) assert.equal(mail[key],false);
  const classify = confidence=>run('Validate category',completion({category:'sales',confidence}),{'Mailbox settings':mail}).category;
  assert.equal(classify(0.6),'review');
  assert.equal(classify(0.9),'sales');
});
test('extract nested base64url text and ignore attachments and drafts',()=>{
  const plain = text=>({mimeType:'text/plain',body:{data:Buffer.from(text).toString('base64url')}});
  const messages=[{id:'m',payload:{parts:[{parts:[plain('Hello'),{...plain('private'),filename:'notes'}]}]}},
    {id:'d',labelIds:['DRAFT'],snippet:'draft'}];
  const c=run('Extract thread',{id:'t',messages},{'Validate category':mail});
  assert.equal(c.messages.length,1);
  assert.equal(c.messages[0].body,'Hello');
  assert.equal(c.latest,true);
});
test('busy interval ends are exclusive and errors close availability',()=>{
  const timeMin='2030-01-07T00:00:00Z',timeMax='2030-01-08T00:00:00Z';
  const slots=primary=>run('Find free slots',{timeMin,timeMax,calendars:{primary}},{'Check request':{...mail,timeMin,timeMax}});
  assert.equal(slots({busy:[{start:'2030-01-07T09:00Z',end:'2030-01-07T09:30Z'}]}).slots[0],'2030-01-07 09:30 UTC');
  assert.equal(slots({busy:[],errors:[{}]}).action,'review');
});
test('unsupported quotes cannot create a proposed reply',()=>{
  const refs={'Search approved answers':{hits:[{reference:'A',answer:'Return within 30 days.'}]}};
  const decide=quote=>run('Validate proposed reply',completion({reply:'Thanks',escalate:false,reference:'A',quote}),refs);
  assert.equal(decide('30 days').action,'draft');
  assert.equal(decide('60 days').action,'review');
});
