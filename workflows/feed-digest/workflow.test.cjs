const test = require('node:test');
const assert = require('node:assert/strict');
const workflow = require('./workflow.json');
function run(name, values, linked = {}) {
  const code = workflow.nodes.find(n => n.name === name).parameters.jsCode;
  const items = values.map(json => ({ json }));
  const input = { first: () => items[0], all: () => items, item: items[0] };
  const lookup = key => ({ first: () => ({json: linked[key][0]}), all: () => linked[key].map(json => ({json})), item: {json: linked[key][0]} });
  return new Function('$input', '$', '$json', code)(input, lookup, values[0]);
}

const filter = rows => run('Filter unique articles',rows).map(i=>i.json);
test('history and within-run dedup preserve content parameters',()=>{
 const out = filter([{URL:'https://news.example/item?id=1'},{link:'https://www.news.example/item/?id=1&utm_source=x'},
 {link:'https://news.example/item?id=2#share'},{link:'https://news.example/item?id=2&gclid=q'},
 {link:'https://news.example/item?id=3',pubDate:'2026-05-12'}]);
 assert.deepEqual(out.map(a=>a.source_url),['https://news.example/item?id=3','https://news.example/item?id=2']);
});
test('signed, malformed and non-HTTPS links are ignored',()=>{
 assert.equal(filter(['file:///a','https://news.example/?token=test','https://a@news.example/a','https://news.example/?%XX=y','http://news.example/'].map(link=>({link}))).length,0);
});
test('reader output and structured extraction retain the same URL',()=>{
 const linked={'Limit to eight':[{source_url:'https://news.example/post',title:'RSS'}]};
 const a=run('Clean and measure',[{title:'Headline',full_article_text:'Loading...\nSample'}],linked).json;
 assert.equal(a.full_text,'Sample');assert.equal(a.source_url,linked['Limit to eight'][0].source_url);
 assert.equal(a.scraped_title,'Headline');
 assert.equal(run('Clean and measure',[{ai_response:'{"content":"Text"}'}],linked).json.full_text,'Text');
});
test('failed extractions stay out of history',()=>{
 assert.throws(()=>run('Collect articles',[{error:true}]));
 const v=run('Collect articles',[{error:true},{error:false,title:'Good'}])[0].json;
 assert.equal(v.metadata.errors,1);assert.equal(v.articles.length,1);
});
