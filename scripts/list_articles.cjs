const fs = require('fs');
let articles = [];
function addArticle(d) { articles.push(d); }
const content = fs.readFileSync('public/documentation/script.js', 'utf8');
const start = content.indexOf('addArticle({');
const end = content.indexOf('const elements =');
eval(content.substring(start, end));

articles.forEach((a, i) => {
  console.log(`${i + 1}. [${a.category}] id: ${a.id} | title: "${a.title}" | screenshot: "${a.screenshot}"`);
});
