import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const path = name=>fileURLToPath(new URL('../../'+name, import.meta.url))
const base='http://localhost:5173'
const capture=process.env.EDUASSIST_SCREENSHOTS==='true'
const live=process.env.EDUASSIST_LIVE_TEST==='true'
const errors=[]
const browser=await chromium.launch({channel:process.env.EDUASSIST_BROWSER||'msedge',headless:true})
const button=(container,name)=>container.getByRole('button',{name,exact:true})
const click=(container,name)=>button(container,name).click()
const go=(page,route)=>page.goto(base+'/'+route,{waitUntil:'networkidle'})
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')

async function screen(page,name){
  await page.waitForLoadState('networkidle')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'Débordement '+name)
  if(!capture)return
  await mkdir(path('docs/screenshots'),{recursive:true})
  await page.screenshot({path:path('docs/screenshots/'+name+'.png'),animations:'disabled'})
}

async function login(teacher){
  const page=await browser.newPage({viewport:{width:1440,height:960},locale:'fr-FR'})
  page.setDefaultTimeout(12000)
  page.on('pageerror',err=>errors.push(err.name))
  page.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.type()+' '+m.location().url.split('/').at(-1)?.split('?')[0])})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)})
  await go(page,'connexion')
  if(teacher)await screen(page,'connexion')
  await click(page,teacher?'Enseignant':'Étudiant')
  await click(page,'Se connecter')
  const home=teacher?'enseignant':'etudiant'
  await page.waitForURL('**/'+home+'/tableau-de-bord')
  await page.getByRole('heading',{name:/Bonjour/}).waitFor()
  await go(page,(teacher?'etudiant':'enseignant')+'/cours')
  await page.waitForURL('**/'+home+'/tableau-de-bord')
  return page
}

async function action(page,endpoint,fn,method='GET'){
  const [response]=await Promise.all([page.waitForResponse(r=>r.request().method()===method&&new URL(r.url()).pathname==='/api/'+endpoint,{timeout:160000}),fn()])
  console.log(method,endpoint,response.status())
  assert.ok(response.ok())
  if(response.status()!==204)return response.json()
}

async function readPdf(page,container,file){
  await click(container,'Consulter le PDF')
  await page.getByText('1 / 2').waitFor()
  for(const n of [1,2]){
    if(n===2)await click(page,'Page suivante')
    await page.waitForFunction(n=>{
      const c=document.querySelector('canvas[aria-label="Page '+n+'"]')
      if(!c||c.width<500||document.querySelector('dialog [role=status]'))return false
      return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===0&&v<120)
    },n)
  }
  await click(page,'Page précédente')
  await page.getByText('1 / 2').waitFor()
  await click(page,'Fermer le PDF')
  const [download]=await Promise.all([page.waitForEvent('download'),click(container,'Télécharger le PDF')])
  assert.equal(digest(await readFile(await download.path())),digest(await readFile(path('output/pdf/'+file))))
}

async function courses(t,s){
  const label='Atelier E2E '+Date.now()
  await go(t,'enseignant/cours')
  await click(t,'Nouveau cours')
  await t.getByLabel('Titre',{exact:true}).fill(label)
  await t.getByLabel('Matière',{exact:true}).fill('Atelier')
  const desc="L'atelier <strong>SQL</strong>"
  await t.getByLabel('Description',{exact:true}).fill(desc)
  const course=await action(t,'courses',()=>click(t,'Créer'),'POST')
  const item=t.locator('article').filter({hasText:label})
  const endpoint='courses/'+course.id
  try {
    await item.getByText(desc,{exact:true}).waitFor()
    await click(item,'Modifier')
    await t.getByLabel('Titre',{exact:true}).fill(label+' révisé')
    await action(t,endpoint,()=>click(t,'Enregistrer'),'PUT')
    await item.getByText(label+' révisé').waitFor()
    for(const [name,file] of [['Importer PDF','java.pdf'],['Remplacer PDF','sql.pdf']]){
      const [chooser]=await Promise.all([t.waitForEvent('filechooser'),click(item,name)])
      const metadata=await action(t,endpoint+'/document',()=>chooser.setFiles(path('output/pdf/'+file)),'POST')
      assert.equal(metadata.courseId,course.id)
      assert.ok(metadata.extractedCharacters>2000)
      console.log('Extraction',metadata.extractedCharacters)
      await readPdf(t,item,file)
    }
    await go(s,'etudiant/cours')
    await s.getByPlaceholder('Rechercher un cours').fill(label)
    await s.getByRole('link',{name:new RegExp(label)}).click()
    await s.waitForURL('**/etudiant/cours/'+course.id)
    await s.getByText(desc,{exact:true}).waitFor()
    await readPdf(s,s,'sql.pdf')
  }finally{
    t.once('dialog',d=>d.message().includes(label)?d.accept():d.dismiss())
    await action(t,endpoint,()=>click(item,'Supprimer'),'DELETE')
    await item.waitFor({state:'detached'})
  }
}
async function generation(page){
  await go(page,'etudiant/cours')
  const course=page.getByRole('link',{name:/Bases de données relationnelles et SQL.*Démo/})
  await course.click()
  await page.getByRole('link',{name:'Poser une question'}).click()
  const id=new URL(page.url()).searchParams.get('courseId')
  assert.ok(id)
  const question='Au club Atlas, sans HAVING, compare le nombre de prêts de Salma, Yassine et Inès. Comment obtenir ce classement en SQL avec LEFT JOIN et COUNT ?'
  await page.getByLabel('Question',{exact:true}).fill(question)
  const chat=await action(page,'ai/chat',()=>click(page,'Envoyer'),'POST')
  assert.equal(chat.foundInCourse,true)
  assert.equal(chat.partialCoverage,false)
  await page.locator(".markdown").first().waitFor()
  await screen(page,"assistant")
  for (const reg of [/Salma.{0,30}(3|trois)/i,/Yassine.{0,30}(2|deux)/i,/In[èe]s.{0,30}(0|zéro|aucun)/i])assert.ok(reg.test(chat.answer))
  await page.locator('.markdown pre code').first().waitFor()
  await page.locator('.markdown li').first().waitFor()

  await go(page,'etudiant/fiches?courseId='+id)
  await page.locator('select').last().selectOption('SHORT')
  const summary=await action(page,'ai/summary',()=>click(page,'Générer la fiche'),'POST')
  assert.equal(summary.partialCoverage,false)
  assert.equal(summary.sectionsUsed,summary.totalSections)
  assert.match(summary.markdown,/SQL|jointure/i)
  await page.locator(".markdown h2").first().waitFor()
  assert.equal(await page.locator(".markdown h2").count(),6)
  console.log('Fiche',summary.sectionsUsed,'sections source,',summary.markdown.length,'caractères')
  await page.locator('.markdown').waitFor()
  await screen(page,'fiche')
  await go(page,'etudiant/quiz?courseId='+id)
  const quiz=await action(page,'quizzes/generate',()=>click(page,'Générer'),'POST')
  assert.equal(quiz.questions.length,5)
  for(const q of quiz.questions){
    assert.deepEqual(Object.keys(q).sort(),['id','options','statement'])
    assert.equal(q.options.length,4)
  }
  await screen(page,'quiz')
  for(let i=0;i<quiz.questions.length;i++){
    await page.locator('button[aria-pressed]').nth(i%4).click()
    if(i<4)await click(page,'Suivant')
  }
  page.once('dialog',d=>d.accept())
  const result=await action(page,'quizzes/'+quiz.id+'/submit',()=>click(page,'Terminer le quiz'),'POST')
  assert.equal(result.corrections.length,5)
  assert.equal(result.score,20*result.corrections.filter(c=>c.correct).length)
  assert.ok(result.corrections.every(c=>c.explanation&&c.correct===(c.selectedAnswerIndex===c.correctAnswerIndex)))
  await page.getByText('Résultat officiel').waitFor()
  await screen(page,'correction')
  console.log('Quiz',quiz.id,result.score,'/100')
  return quiz.id
}

async function verifyResults(page,teacher,quizId){
  const role=teacher?'enseignant':'etudiant'
  await go(page,role+'/resultats')
  const rows=await action(page,teacher?'results/teacher':'results/me',()=>click(page,'Actualiser les résultats'))
  const row=quizId?rows.find(r=>r.quizId===quizId):rows.find(r=>r.quizTitle==='Démo · SQL')
  assert.ok(row)
  await page.locator('tbody tr').filter({hasText:row.quizTitle}).getByText(row.score+'/100',{exact:true}).first().waitFor()
  if(teacher){
    await page.getByLabel('Filtrer par cours').selectOption(String(row.courseId))
    await page.getByLabel('Trier').selectOption('score')
    assert.equal(await page.locator('tbody tr').count(),rows.filter(r=>r.courseId===row.courseId).length)
  }else{
    await page.locator('a[href="/etudiant/quiz?result='+row.quizId+'"]').click()
    await page.getByText('Score : '+row.score+'/100').waitFor()
  }
  await go(page,role+'/tableau-de-bord')
  const stats=await action(page,'dashboard/'+(teacher?'teacher':'student'),()=>click(page,'Actualiser'))
  assert.equal(stats.completedQuizzes,rows.length)
  assert.ok(Math.abs(stats.averageScore-rows.reduce((sum,r)=>sum+r.score,0)/rows.length)<0.01)
  if(!teacher)assert.ok(stats.scoreHistory.some(h=>h.quizId===row.quizId&&h.score===row.score))
  if(live && quizId)assert.ok(stats.recentResults.some(r=>r.id===row.id&&r.score===row.score))
  console.log(role,stats.completedQuizzes,'quiz, moyenne',stats.averageScore)
  return row
}

async function layout(page,teacher){
  const role=teacher?'enseignant':'etudiant'
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:width===390?844:960})
    for(const route of ['tableau-de-bord','cours','resultats',...(teacher?[]:['assistant','fiches','quiz'])]){
      await go(page,role+'/'+route)
      await page.locator('main h1').first().waitFor()
      if(route==='tableau-de-bord')await page.waitForTimeout(1700)
      await screen(page,role+'-'+route+(width===390?'-mobile':''))
    }
  }
  await click(page,'Ouvrir le menu')
  await page.getByRole('navigation').getByText('Tableau de bord').click()
  await page.getByText(/Bonjour,/).waitFor()
  await click(page,'Déconnexion')
  await page.waitForURL('**/connexion')
  await go(page,role+'/cours')
  await page.waitForURL('**/connexion')
}

try{
  console.log('Edge/Chromium',browser.version())
  const t=await login(true)
  const s=await login(false)
  if (!live) await courses(t,s)
  const quizId=live?await generation(s):Number(process.env.EDUASSIST_QUIZ_ID)
  const row=await verifyResults(s,false,quizId)
  const other=await verifyResults(t,true,row.quizId)
  assert.deepEqual(row,other)
  await layout(s,false)
  await layout(t,true)
  assert.deepEqual(errors,[])
  console.log('OK · deux rôles, PDF, corrections, statistiques, desktop et mobile')
}finally{
  if(errors.length)console.warn(errors)
  await browser.close()
}
