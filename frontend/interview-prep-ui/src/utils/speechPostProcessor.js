/**
 * Context-aware technical speech post-processor for Full-Stack (.NET + React + SQL) interviews.
 * Improves Web Speech API accuracy by:
 * 1. Scoring SpeechRecognition alternatives against the active question & tech vocabulary.
 * 2. Applying unambiguous tech-term normalizations and question-context phonetic fixes
 *    (e.g., "kaise" / "cashe" -> "cache" when answering a caching question).
 */

const TECH_VOCABULARY = new Set([
  'cache', 'caching', 'cached', 'redis', 'imemorycache', 'memory', 'distributed',
  'cors', 'jwt', 'linq', 'sql', 'dapper', 'ef', 'core', 'entity', 'framework',
  'dbcontext', 'ienumerable', 'iqueryable', 'async', 'await', 'task', 'thread',
  'middleware', 'pipeline', 'controller', 'service', 'repository', 'dependency',
  'injection', 'singleton', 'scoped', 'transient', 'interface', 'abstract',
  'polymorphism', 'encapsulation', 'inheritance', 'abstraction', 'constructor',
  'delegate', 'lambda', 'generics', 'reflection', 'serialization', 'dto', 'crud',
  'orm', 'api', 'rest', 'http', 'https', 'get', 'post', 'put', 'delete', 'patch',
  'status', 'token', 'authentication', 'authorization', 'claims', 'bearer',
  'signalr', 'websocket', 'react', 'component', 'props', 'state', 'usestate',
  'useeffect', 'usememo', 'usecallback', 'redux', 'virtual', 'dom', 'hooks',
  'closure', 'promise', 'hoisting', 'prototype', 'typescript', 'javascript',
  'index', 'clustered', 'nonclustered', 'stored', 'procedure', 'transaction',
  'acid', 'normalization', 'join', 'primary', 'foreign', 'key', 'microservices',
  'docker', 'garbage', 'collector', 'clr', 'dotnet', 'csharp', 'aspnet',
  'expiration', 'sliding', 'absolute', 'invalidation', 'eviction', 'throughput',
]);

const DOMAIN_EXPANSIONS = {
  caching: ['cache', 'caching', 'cached', 'redis', 'imemorycache', 'memory', 'expiration', 'sliding', 'absolute', 'invalidation'],
  cache: ['cache', 'caching', 'cached', 'redis', 'imemorycache', 'memory', 'expiration'],
  redis: ['redis', 'cache', 'caching', 'distributed', 'memory'],
  imemorycache: ['imemorycache', 'memory', 'cache', 'caching'],
  cors: ['cors', 'origin', 'header', 'preflight', 'policy'],
  linq: ['linq', 'ienumerable', 'iqueryable', 'deferred', 'query', 'lambda'],
  jwt: ['jwt', 'token', 'bearer', 'claims', 'signature', 'authentication'],
  sql: ['sql', 'query', 'index', 'join', 'stored', 'procedure', 'transaction'],
  dapper: ['dapper', 'orm', 'micro', 'sql', 'query'],
  entityframeworkcore: ['entity', 'framework', 'ef', 'dbcontext', 'migration', 'linq'],
  aspnetcore: ['aspnet', 'middleware', 'pipeline', 'dependency', 'injection', 'controller'],
  reactjs: ['react', 'component', 'hooks', 'usestate', 'useeffect', 'virtual', 'dom'],
  authentication: ['authentication', 'authorization', 'jwt', 'token', 'claims', 'identity'],
};

const NON_ENGLISH_CACHE_CONFUSIONS = new Set(['kaise', 'cashe', 'kash', 'casha', 'catche']);

/**
 * Extracts normalized lowercase context keywords from question text and category.
 */
export function extractContextKeywords(questionText = '', category = '') {
  const combined = `${questionText} ${category}`.toLowerCase();
  const rawTokens = combined
    .replace(/[^a-z0-9#+.\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const keywords = new Set(rawTokens);
  for (const token of rawTokens) {
    const clean = token.replace(/[^a-z0-9]/g, '');
    if (DOMAIN_EXPANSIONS[clean]) {
      for (const expanded of DOMAIN_EXPANSIONS[clean]) {
        keywords.add(expanded);
      }
    }
  }
  return keywords;
}

/**
 * Picks the best alternative from a Web Speech API SpeechRecognitionResult
 * using question context, tech vocabulary, and recognition confidence.
 */
export function selectBestSpeechAlternative(result, contextKeywords = new Set()) {
  if (!result || result.length === 0) return '';
  if (result.length === 1) return result[0]?.transcript || '';

  const hasCacheContext =
    contextKeywords.has('cache') ||
    contextKeywords.has('caching') ||
    contextKeywords.has('redis') ||
    contextKeywords.has('imemorycache');

  let bestTranscript = result[0]?.transcript || '';
  let bestScore = -Infinity;

  for (let i = 0; i < result.length; i++) {
    const alt = result[i];
    const text = (alt?.transcript || '').trim();
    if (!text) continue;

    const confidence = typeof alt.confidence === 'number' && alt.confidence > 0 ? alt.confidence : 0.7;
    let score = confidence * 10 + (i === 0 ? 0.5 : 0);

    const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
    for (const w of words) {
      if (contextKeywords.has(w)) {
        score += 4.5;
      } else if (TECH_VOCABULARY.has(w)) {
        score += 2.0;
      }

      if (hasCacheContext && NON_ENGLISH_CACHE_CONFUSIONS.has(w)) {
        score -= 3.5;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestTranscript = text;
    }
  }

  return bestTranscript;
}

const UNAMBIGUOUS_REPLACEMENTS = [
  [/\bsee sharp\b/gi, 'C#'],
  [/\bc sharp\b/gi, 'C#'],
  [/\bdot net\b/gi, '.NET'],
  [/\ba\s*s\s*p\s*dot\s*net\b/gi, 'ASP.NET'],
  [/\be\s*f\s*core\b/gi, 'EF Core'],
  [/\b(?:i|eye)\s+memory\s+cache\b/gi, 'IMemoryCache'],
  [/\bj\s*w\s*t\b/gi, 'JWT'],
  [/\bd\s*t\s*o\b/gi, 'DTO'],
  [/\bc\s*r\s*u\s*d\b/gi, 'CRUD'],
  [/\bo\s*r\s*m\b/gi, 'ORM'],
  [/\ba\s*p\s*i\b/gi, 'API'],
  [/\bs\s*q\s*l\b/gi, 'SQL'],
  [/\bsignal\s+r\b/gi, 'SignalR'],
  [/\buse\s+state\b/gi, 'useState'],
  [/\buse\s+effect\b/gi, 'useEffect'],
  [/\buse\s+memo\b/gi, 'useMemo'],
  [/\buse\s+callback\b/gi, 'useCallback'],
  [/\buse\s+ref\b/gi, 'useRef'],
  [/\ba\s+sink\b/gi, 'async'],
  [/\ba\s+wait\b/gi, 'await'],
  [/\bcashe\b/gi, 'cache'],
  [/\bpoly\s+morphism\b/gi, 'polymorphism'],
  [/\bmiddle\s+(?:where|wear)\b/gi, 'middleware'],
  [/\bdependency\s+in\s+jection\b/gi, 'dependency injection'],
  [/\bi\s+enumerable\b/gi, 'IEnumerable'],
  [/\bi\s+queryable\b/gi, 'IQueryable'],
  [/\bdb\s+context\b/gi, 'DbContext'],
];

/**
 * Corrects unambiguous technical terms and question-context-specific phonetic misrecognitions
 * without altering normal English grammar or unrelated words.
 */
export function correctTechnicalSpeechTerms(text, questionText = '', category = '') {
  if (!text || !text.trim()) return '';

  let result = text;

  for (const [pattern, replacement] of UNAMBIGUOUS_REPLACEMENTS) {
    result = result.replace(pattern, replacement);
  }

  const contextStr = `${questionText} ${category}`.toLowerCase();

  // Caching context: "kaise", "cashe", "kash", "cash", "catche" -> "cache"; "reddish" -> "Redis"
  if (/\b(cache|caching|redis|imemorycache|memory)\b/.test(contextStr)) {
    result = result.replace(/\b(kaise|cashe|kash|casha|catche|cash)\b/gi, 'cache');
    result = result.replace(/\b(caching|cashing|kashing|caishing)\b/gi, 'caching');
    result = result.replace(/\b(reddish|radish|read is|ready is)\b/gi, 'Redis');
  }

  // CORS context: "course", "cores", "chorus" -> "CORS"
  if (/\b(cors|cross[- ]origin)\b/.test(contextStr)) {
    result = result.replace(/\b(course|cores|chorus)\b/gi, 'CORS');
  }

  // LINQ context: "link" -> "LINQ" (avoid changing "linked")
  if (/\b(linq|ienumerable|iqueryable)\b/.test(contextStr)) {
    result = result.replace(/\blink\b(?!ed\b)/gi, 'LINQ');
  }

  // JWT context
  if (/\b(jwt|token|auth|authentication|authorization)\b/.test(contextStr)) {
    result = result.replace(/\b(jvt|jbt|j\.w\.t\.?)\b/gi, 'JWT');
  }

  // SQL / Dapper context
  if (/\b(sql|sqlserver|database|query|dapper|stored)\b/.test(contextStr)) {
    result = result.replace(/\bsequel\b/gi, 'SQL');
    if (/\bdapper\b/.test(contextStr)) {
      result = result.replace(/\b(diaper|dipper)\b/gi, 'Dapper');
    }
  }

  return result.replace(/\s+/g, ' ').trim();
}

/**
 * Merges a new finalized segment into existing transcript while avoiding
 * duplicated boundary words caused by continuous speech restarts.
 */
export function mergeTranscriptSegments(previousText, newSegment) {
  const prev = (previousText || '').trim();
  const next = (newSegment || '').trim();
  if (!next) return prev;
  if (!prev) return next;

  const prevWords = prev.split(/\s+/);
  const nextWords = next.split(/\s+/);
  const maxOverlap = Math.min(4, prevWords.length, nextWords.length);

  for (let overlap = maxOverlap; overlap >= 1; overlap--) {
    const prevTail = prevWords.slice(-overlap).join(' ').toLowerCase();
    const nextHead = nextWords.slice(0, overlap).join(' ').toLowerCase();
    if (prevTail === nextHead) {
      const remainder = nextWords.slice(overlap).join(' ');
      return remainder ? `${prev} ${remainder}` : prev;
    }
  }

  return `${prev} ${next}`;
}
