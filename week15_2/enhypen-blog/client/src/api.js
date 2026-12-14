const STORAGE_KEY = 'enhypen_blog_fallback_posts_v2';

const SEED_POSTS = [
  {
    id: 'post-1',
    title: "ROMANCE : UNTOLD — Why 'XO (Only If You Say Yes)' Hits Different",
    era: 'ROMANCE : UNTOLD',
    tag: 'Album Review',
    member: 'All Members',
    author: 'Aaditi',
    createdAt: '2026-12-08',
    mood: 'sweet & dreamy',
    coverTone: 'sage',
    coverImage: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/9b/b3/43/9bb34374-15bd-d2ff-2397-6173b929518f/198704025143_Cover.jpg/600x600bb.jpg',
    summary:
      "Trading the dark vampire lore for warm synth-pop grooves while keeping ENHYPEN's unmistakable harmonies and sharp choreography.",
    content:
      "ROMANCE : UNTOLD feels like flipping to a bright new chapter in the same storybook. 'XO (Only If You Say Yes)' leans into retro-tinged synth-pop and falsetto hooks, especially in Heeseung and Sunoo's chorus lines.\n\nMeanwhile, B-sides like 'Moonstruck' and 'Brought The Heat Back' remind you they still own moody basslines and high-energy performance stages. Favorite detail: the way Jay and Jake carry the bridge right before the final key lift.",
    likes: 24,
    comments: [
      {
        id: 'c-1',
        author: 'Engene07',
        text: 'Moonstruck is easily my most replayed track of the year!',
        createdAt: '2026-12-09',
      },
    ],
  },
  {
    id: 'post-2',
    title: 'Decoding the DARK BLOOD Vampire Lore & Concept Trailers',
    era: 'DARK BLOOD',
    tag: 'Lore & Theories',
    member: 'Sunghoon & Ni-ki',
    author: 'Aaditi',
    createdAt: '2026-12-10',
    mood: 'cinematic',
    coverTone: 'espresso',
    coverImage: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/1c/89/10/1c891026-08a1-bbcd-e18e-b5acfe0bd2c7/196922402876_Cover.jpg/600x600bb.jpg',
    summary:
      "Notes on the crimson motifs, castle choreography in 'Bite Me', and how the Dark Moon webtoon ties back to their debut MV.",
    content:
      "Every time I rewatch the DARK BLOOD concept trailer, I catch another parallel to Border: Day One. From the chandelier silhouettes to Sunghoon's opening narration and Ni-ki's center break in 'Bite Me', the whole era treats music videos like short films.\n\nEven the minimalism of the chorus — just that stark bassline and paired choreography — made the comeback unforgettable.",
    likes: 31,
    comments: [
      {
        id: 'c-2',
        author: 'VampArchive',
        text: 'The transition from Fate into Bite Me on tour gave me chills.',
        createdAt: '2026-12-11',
      },
    ],
  },
  {
    id: 'post-3',
    title: 'FATE PLUS Concert Diary: Best Live Vocals & Ment Moments',
    era: 'FATE PLUS Tour',
    tag: 'Concert Notes',
    member: 'Jungwon & Jay',
    author: 'Aaditi',
    createdAt: '2026-12-12',
    mood: 'energetic',
    coverTone: 'cream',
    coverImage: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/41/28/1f/41281f48-8dc9-45aa-bc47-1ffaf7eb913a/192641819957_Cover.jpg/600x600bb.jpg',
    summary:
      "From Jungwon's steady leader ments to Jay's live guitar energy and the crowd chanting 'Go Big or Go Home' during encore.",
    content:
      "Nothing compares to hearing 'Drunk-Dazed' and 'Go Big or Go Home' in an arena full of Engene lightsticks. Jungwon kept checking in on every section of the crowd between songs, and Jake's English ment had everyone laughing.\n\nEncore highlight: 'Orange Flower' followed by an acoustic-style singalong before the confetti cannon dropped.",
    likes: 19,
    comments: [],
  },
  {
    id: 'post-4',
    title: "Member Spotlight: Why Heeseung & Sunoo's Vocal Contrast Works",
    era: 'ORANGE BLOOD',
    tag: 'Members',
    member: 'Heeseung & Sunoo',
    author: 'Aaditi',
    createdAt: '2026-12-13',
    mood: 'warm',
    coverTone: 'butter',
    coverImage: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/39/48/3a/39483a7b-71a2-67b2-993d-081d4da36877/196922723216_Cover.jpg/600x600bb.jpg',
    summary:
      "Breaking down how Heeseung's R&B runs and Sunoo's bright, expressive tone balance ENHYPEN's bridges.",
    content:
      "One of the secret weapons in ENHYPEN's discography is vocal contrast. Heeseung brings an effortless R&B texture and ad-libs on top of the mix, while Sunoo cuts right through with crystal-clear tone and emotional phrasing—especially on 'Sweet Venom' and 'Still Monster'.\n\nPut Jake's warm mid-range and Jungwon's distinct timbre alongside them and every chorus feels instantly recognizable.",
    likes: 27,
    comments: [],
  },
];

let resolvedBase = null; // '' for same-origin, 'http://localhost:3001', or null (localStorage fallback)

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_POSTS));
  return SEED_POSTS.map((p) => ({ ...p, comments: [...p.comments] }));
}

function saveLocal(posts) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
}

export async function detectBackend() {
  const candidates = window.location.protocol.startsWith('http')
    ? ['', 'http://localhost:3001']
    : ['http://localhost:3001'];

  for (const base of candidates) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 900);
      const res = await fetch(`${base}/api/health`, { signal: controller.signal });
      clearTimeout(t);
      if (res.ok) {
        const info = await res.json();
        if (info && info.service === 'enhypen-blog-api') {
          resolvedBase = base;
          return { mode: 'express', base: base || window.location.origin };
        }
      }
    } catch (_) {}
  }
  resolvedBase = null;
  return { mode: 'local', base: 'localStorage' };
}

async function request(path, options) {
  if (resolvedBase === null) {
    throw new Error('OFFLINE_FALLBACK');
  }
  const res = await fetch(`${resolvedBase}${path}`, {
    headers: options?.body ? { 'Content-Type': 'application/json' } : undefined,
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export async function fetchPosts({ tag = 'All', q = '' } = {}) {
  try {
    const params = new URLSearchParams();
    if (tag && tag !== 'All') params.set('tag', tag);
    if (q) params.set('q', q);
    const qs = params.toString();
    return await request(`/api/posts${qs ? '?' + qs : ''}`);
  } catch (err) {
    if (err.message !== 'OFFLINE_FALLBACK') throw err;
    let posts = loadLocal();
    if (tag && tag !== 'All') {
      posts = posts.filter((p) => p.tag.toLowerCase() === tag.toLowerCase());
    }
    if (q) {
      const needle = q.toLowerCase();
      posts = posts.filter((p) =>
        [p.title, p.summary, p.content, p.era, p.tag, p.member, p.author]
          .filter(Boolean)
          .some((f) => f.toLowerCase().includes(needle))
      );
    }
    return posts;
  }
}

export async function createPost(payload) {
  try {
    return await request('/api/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err.message !== 'OFFLINE_FALLBACK') throw err;
    if (!payload.title?.trim() || !payload.content?.trim()) {
      throw new Error('title and content are required');
    }
    const posts = loadLocal();
    const created = {
      id: `post-${Date.now()}`,
      title: payload.title.trim(),
      era: payload.era?.trim() || 'ROMANCE : UNTOLD',
      tag: payload.tag?.trim() || 'Fan Notes',
      member: payload.member?.trim() || 'All Members',
      author: payload.author?.trim() || 'Aaditi',
      createdAt: new Date().toISOString().slice(0, 10),
      mood: payload.mood?.trim() || 'nostalgic',
      coverTone: payload.coverTone || 'sage',
      coverImage: payload.coverImage?.trim() || '',
      summary:
        payload.summary?.trim() ||
        payload.content.trim().slice(0, 130) + (payload.content.trim().length > 130 ? '…' : ''),
      content: payload.content.trim(),
      likes: 0,
      comments: [],
    };
    posts.unshift(created);
    saveLocal(posts);
    return created;
  }
}

export async function updatePost(id, payload) {
  try {
    return await request(`/api/posts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err.message !== 'OFFLINE_FALLBACK') throw err;
    const posts = loadLocal();
    const idx = posts.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Post not found');
    posts[idx] = { ...posts[idx], ...payload };
    saveLocal(posts);
    return posts[idx];
  }
}

export async function deletePost(id) {
  try {
    return await request(`/api/posts/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch (err) {
    if (err.message !== 'OFFLINE_FALLBACK') throw err;
    const posts = loadLocal().filter((p) => p.id !== id);
    saveLocal(posts);
    return { message: 'Post deleted' };
  }
}

export async function likePost(id) {
  try {
    return await request(`/api/posts/${encodeURIComponent(id)}/like`, { method: 'POST' });
  } catch (err) {
    if (err.message !== 'OFFLINE_FALLBACK') throw err;
    const posts = loadLocal();
    const post = posts.find((p) => p.id === id);
    if (!post) throw new Error('Post not found');
    post.likes = (post.likes || 0) + 1;
    saveLocal(posts);
    return post;
  }
}

export async function addComment(id, payload) {
  try {
    return await request(`/api/posts/${encodeURIComponent(id)}/comments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err.message !== 'OFFLINE_FALLBACK') throw err;
    if (!payload.text?.trim()) throw new Error('comment text is required');
    const posts = loadLocal();
    const post = posts.find((p) => p.id === id);
    if (!post) throw new Error('Post not found');
    post.comments = post.comments || [];
    post.comments.push({
      id: `c-${Date.now()}`,
      author: payload.author?.trim() || 'Anonymous Engene',
      text: payload.text.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    });
    saveLocal(posts);
    return post;
  }
}

export async function resetPosts() {
  try {
    return await request('/api/posts/reset', { method: 'POST' });
  } catch (err) {
    if (err.message !== 'OFFLINE_FALLBACK') throw err;
    saveLocal(SEED_POSTS);
    return { posts: SEED_POSTS };
  }
}

export async function fetchEnhypenWiki() {
  const res = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/Enhypen');
  if (!res.ok) throw new Error(`Wikipedia HTTP ${res.status}`);
  return res.json();
}

function fetchItunesJsonp(url) {
  return new Promise((resolve, reject) => {
    const cbName = '__itunesCb_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    const script = document.createElement('script');
    const cleanup = () => {
      delete window[cbName];
      if (script.parentNode) script.parentNode.removeChild(script);
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('iTunes request timed out'));
    }, 8000);

    window[cbName] = (data) => {
      clearTimeout(timer);
      cleanup();
      resolve(data);
    };
    script.onerror = () => {
      clearTimeout(timer);
      cleanup();
      reject(new Error('Could not reach iTunes API'));
    };
    script.src = `${url}&callback=${cbName}`;
    document.head.appendChild(script);
  });
}

export async function fetchEnhypenReleases(query = '') {
  const clean = query.trim();
  const term = clean ? `ENHYPEN ${clean}` : 'ENHYPEN';
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=25`;

  let data;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`iTunes API HTTP ${res.status}`);
    data = await res.json();
  } catch (_) {
    // On file:// (Origin: null), iTunes omits Access-Control-Allow-Origin; use its official JSONP callback
    data = await fetchItunesJsonp(url);
  }

  const list = (data.results || []).filter(
    (item) => item.artistName && item.artistName.toUpperCase().includes('ENHYPEN')
  );
  return list.sort((a, b) => new Date(b.releaseDate) - new Date(a.releaseDate));
}
