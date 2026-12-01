import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Liquid } from 'liquidjs';
import { renderSection } from './sections.mjs';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const output = path.join(root, 'dist');
const engine = new Liquid({
  root: path.join(root, 'templates'),
  extname: '.liquid',
  outputEscape: 'escape',
  jsTruthy: true
});

// Only these local resources are included in the Pages artifact.
const publicFiles = [
  'assets/favicon.svg',
  'assets/images/boju-zhang.webp',
  'assets/styles.css',
  'assets/sections.css',
  'assets/theme.js',
  'assets/main.js',
  'assets/papers.js',
  'assets/fonts/roboto-latin.woff2',
  'assets/fonts/roboto-latin-italic.woff2',
  'assets/licenses/roboto.txt',
  'assets/licenses/al-folio.txt',
  'cv/cv.pdf'
];

const sections = {
  about: 'About',
  publications: 'Publications',
  education: 'Education',
  experience: 'Experience',
  projects: 'Projects',
  news: 'News',
  contact: 'Contact',
  service: 'Academic service'
};
const mainPages = ['about', 'publications', 'projects', 'experience', 'education'];
const subtitles = {
  publications: 'Papers and preprints, organized by year.',
  education: 'Degrees and academic training.',
  experience: 'Research and teaching appointments.',
  projects: 'Selected software projects.',
  news: 'Recent academic updates.',
  contact: 'Correspondence and academic profiles.',
  service: 'Teaching, reviewing, and community service.'
};
const dir = key => key === 'about' ? '' : key + '/';
const esc = (value = '') => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
const english = value => typeof value === 'string' ? value : value?.en || '';

function assetURL(value, prefix) {
  if (!value) return '';
  if (/^(https?:\/\/|mailto:)/i.test(value)) return value;
  if (/^[\w./-]+$/.test(value) && !value.startsWith('/') && !value.split('/').includes('..')) return prefix + value;
  throw new Error('Invalid URL in site data: ' + value);
}

function visiblePages(data) {
  return Object.keys(sections).filter(key => {
    if (key === 'about') return true;
    if (data.sections[key] === false) return false;
    if (data.site.showPlaceholders) return true;
    if (key === 'education') return data.education.length > 0 || data.awards.length > 0;
    if (key === 'contact') return english(data.contact) || data.profile.email ||
      english(data.profile.location) || Object.values(data.profile.links).some(Boolean);
    return data[key].length > 0;
  });
}

function homeModel(ctx, pages, rawURL) {
  const { data, route } = ctx;
  const { profile, site } = data;
  const subtitle = [english(profile.role), english(profile.affiliation)].filter(Boolean).join(' · ');
  const paragraphs = data.about.map(paragraph => {
    const parts = Array.isArray(paragraph) ? paragraph : [paragraph];
    return parts.map(part => part?.url
      ? {text:english(part.label), href:rawURL(part.url)}
      : {text:english(part)}
    ).filter(part => part.text);
  }).filter(paragraph => paragraph.length);
  if (!paragraphs.length && site.showPlaceholders) {
    paragraphs.push([{text:'Biography forthcoming.'}]);
  }
  const biographyLinks = new Set(paragraphs.flat().map(part => part.href));
  const socials = [
    ['Email', profile.email && 'mailto:' + profile.email],
    ['Google Scholar', profile.links.scholar], ['ORCID', profile.links.orcid], ['GitHub', profile.links.github],
    ['CV', profile.cv]
  ].filter(([, href]) => href).map(([label, href]) => ({label, href:rawURL(href)}))
    .filter(link => !biographyLinks.has(link.href));
  const papers = pages.includes('publications') ? data.publications.filter(item => item.selected).slice(0, 3).map(item => ({
    title: english(item.title),
    href: rawURL(item.url) || route('publications'),
    citation: [english(item.venue), item.year].filter(Boolean).join(' · '),
    highlight: english(item.highlight)
  })) : [];
  const teaching = data.experience.filter(item => english(item.course));
  const honors = data.awards.filter(item => item.selected);
  const summaries = [
    {page:'experience', heading:'Teaching assistantships', href:route('experience'),
      entries:teaching.map(item => ({title:english(item.course), period:english(item.period)}))},
    {page:'education', heading:'Selected honors', href:route('education') + '#honors-and-awards',
      entries:honors.map(item => ({title:english(item.title), period:english(item.period)}))}
  ].filter(group => pages.includes(group.page) && group.entries.length);
  const news = pages.includes('news') ? {
    title:'News', href:route('news'),
    empty:'No announcements yet.',
    items:data.news.slice(0,3).map(item => ({date:item.date, text:english(item.text), href:rawURL(item.url)}))
  } : null;
  return {
    profile: { name:english(profile.name) || 'bojuzhang', subtitle,
      image:rawURL(profile.photo), alt:english(profile.name) || 'Profile photo' },
    paragraphs, socials, papers, publicationsHref:route('publications'), summaries, news
  };
}

async function renderPage(data, key, pages) {
  const folder = dir(key);
  const prefix = folder ? '../' : './';
  const route = page => prefix + dir(page);
  const rawURL = value => assetURL(value, prefix);
  const ctx = { data, esc, route,
    txt:value => esc(english(value)), url:value => esc(rawURL(value)) };
  const items = keys => keys.filter(k => pages.includes(k)).map(k => ({
    label:sections[k], href:route(k), current:k === key
  }));
  const name = english(data.profile.name);
  const brand = name || 'bojuzhang';
  const pageTitle = key === 'about' ? 'Academic profile' : sections[key];
  const description = key === 'about' ? english(data.site.description) || pageTitle : subtitles[key];
  const content = key === 'about'
    ? await engine.renderFile('about', homeModel(ctx, pages, rawURL))
    : await engine.renderFile('page', {
      page:{title:pageTitle, description},
      content:renderSection(key, ctx)
    });
  const base = data.site.url && data.site.url.replace(/\/$/, '') + '/';
  const menu = items(mainPages);
  if (data.profile.cv) menu.push({label:'CV', href:rawURL(data.profile.cv)});
  return engine.renderFile('layout', {
    content, title:pageTitle + ' · ' + brand, description,
    canonical:base && base + folder,
    prefix, brand, isHome:key === 'about', home:route('about'), menu,
    footerMenu:items(['news','service','contact']),
    year:new Date().getUTCFullYear(), updated:data.site.updated,
    hasPapers:key === 'publications',
  });
}

function validate(data) {
  for (const key of ['about', 'news', 'publications', 'education', 'experience', 'projects', 'awards', 'service']) {
    if (!Array.isArray(data[key])) throw new Error(`data/site.json: "${key}" must be an array.`);
  }
  if (!data.profile || !data.site || !data.sections || !data.profile.links) throw new Error('Missing site, profile, profile.links, or sections configuration.');
  if (data.site.url) {
    const url = new URL(data.site.url);
    if (!['http:', 'https:'].includes(url.protocol) || url.search || url.hash) throw new Error('site.url must be a full HTTP(S) site URL without query or hash.');
  }
  if (data.profile.email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(data.profile.email)) throw new Error('profile.email must contain an email address without mailto:.');
  for (const item of data.publications) {
    if (!/^\d{4}$/.test(String(item.year))) throw new Error('Every publication needs a four-digit year.');
  }
}

export async function build() {
  const data = JSON.parse(await readFile(path.join(root, 'data/site.json'), 'utf8'));
  validate(data);
  const pages = visiblePages(data);
  const files = [];
  for (const key of pages) {
    files.push({folder:dir(key), html:await renderPage(data, key, pages)});
  }
  await rm(output, {recursive:true, force:true});
  await mkdir(output, {recursive:true});
  for (const file of publicFiles) {
    const destination = path.join(output, file);
    await mkdir(path.dirname(destination), {recursive:true});
    await cp(path.join(root, file), destination);
  }
  for (const {folder, html} of files) {
    const parent = path.join(output, folder);
    await mkdir(parent, {recursive:true});
    await writeFile(path.join(parent, 'index.html'), html);
  }
  await writeFile(path.join(output, '.nojekyll'), '');
  console.log('Built ' + files.length + ' English pages in dist/.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build().catch(error => { console.error(error.message); process.exitCode = 1; });
}
