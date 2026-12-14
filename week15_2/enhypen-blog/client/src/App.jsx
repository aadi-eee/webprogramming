import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  addComment,
  createPost,
  deletePost,
  detectBackend,
  fetchEnhypenReleases,
  fetchEnhypenWiki,
  fetchPosts,
  likePost,
  resetPosts,
  updatePost,
} from './api.js';

const TAGS = ['All', 'Album Review', 'Lore & Theories', 'Concert Notes', 'Members', 'Fan Notes'];
const MEMBERS = ['Jungwon', 'Heeseung', 'Jay', 'Jake', 'Sunghoon', 'Sunoo', 'Ni-ki'];
const ERAS = [
  'ROMANCE : UNTOLD',
  'DARK BLOOD',
  'ORANGE BLOOD',
  'FATE PLUS Tour',
  'MANIFESTO : DAY 1',
  'BORDER : DAY ONE',
  'THE SIN : BLISS',
  'DESIRE : UNLEASH',
];

const ERA_COVERS = {
  'ROMANCE : UNTOLD':
    'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/9b/b3/43/9bb34374-15bd-d2ff-2397-6173b929518f/198704025143_Cover.jpg/600x600bb.jpg',
  'DARK BLOOD':
    'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/1c/89/10/1c891026-08a1-bbcd-e18e-b5acfe0bd2c7/196922402876_Cover.jpg/600x600bb.jpg',
  'ORANGE BLOOD':
    'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/39/48/3a/39483a7b-71a2-67b2-993d-081d4da36877/196922723216_Cover.jpg/600x600bb.jpg',
  'FATE PLUS Tour':
    'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/41/28/1f/41281f48-8dc9-45aa-bc47-1ffaf7eb913a/192641819957_Cover.jpg/600x600bb.jpg',
  'MANIFESTO : DAY 1':
    'https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/34/4d/5b/344d5b2a-96c0-d9fd-da01-47cd9091986e/196922083112_Cover.jpg/600x600bb.jpg',
  'BORDER : DAY ONE':
    'https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/d1/69/62/d16962c9-0552-451d-efb0-b6c5184279fb/dj.xyjzyeci.jpg/600x600bb.jpg',
  'THE SIN : BLISS':
    'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/9e/f2/dc/9ef2dc16-eefd-7cad-3d74-adbd0e394991/823375232841_Cover.jpg/600x600bb.jpg',
  'DESIRE : UNLEASH':
    'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/d5/b8/38/d5b83835-ef0a-896f-b42c-b6a2a5961201/198704471889_Cover.jpg/600x600bb.jpg',
};

function getCoverForPost(post) {
  if (post.coverImage) return post.coverImage;
  const key = Object.keys(ERA_COVERS).find(
    (k) => post.era && post.era.toUpperCase().includes(k.toUpperCase())
  );
  return key ? ERA_COVERS[key] : ERA_COVERS['ROMANCE : UNTOLD'];
}

const EMPTY_FORM = {
  title: '',
  era: 'ROMANCE : UNTOLD',
  tag: 'Fan Notes',
  member: 'All Members',
  author: 'Aaditi',
  mood: 'warm',
  coverTone: 'sage',
  coverImage: '',
  summary: '',
  content: '',
};

function parseRoute() {
  const hash = window.location.hash.replace(/^#/, '') || '/';
  if (hash.startsWith('/post/')) {
    return { page: 'post', id: decodeURIComponent(hash.slice('/post/'.length)) };
  }
  if (hash === '/releases') return { page: 'releases' };
  if (hash === '/write') return { page: 'write' };
  if (hash === '/about') return { page: 'about' };
  return { page: 'home' };
}

export default function App() {
  const [route, setRoute] = useState(parseRoute);
  const [backend, setBackend] = useState({ mode: 'checking', base: '' });
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTag, setActiveTag] = useState('All');
  const [search, setSearch] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentText, setCommentText] = useState('');

  // Live Wikipedia + iTunes API state
  const [wiki, setWiki] = useState(null);
  const [releases, setReleases] = useState([]);
  const [feedQuery, setFeedQuery] = useState('');
  const [feedLoading, setFeedLoading] = useState(false);
  const [feedError, setFeedError] = useState('');
  const [playingId, setPlayingId] = useState(null);
  const audioRef = useRef(null);

  function go(path) {
    if (audioRef.current) {
      audioRef.current.pause();
      setPlayingId(null);
    }
    window.location.hash = path;
    setRoute(parseRoute());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  useEffect(() => {
    const onHash = () => {
      setRoute(parseRoute());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('hashchange', onHash);
      if (audioRef.current) audioRef.current.pause();
    };
  }, []);

  async function loadAll(tag = activeTag, q = search) {
    setLoading(true);
    setError('');
    try {
      const list = await fetchPosts({ tag, q });
      setPosts(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadLiveUpdates(q = feedQuery) {
    setFeedLoading(true);
    setFeedError('');
    try {
      const [wikiRes, relRes] = await Promise.allSettled([
        fetchEnhypenWiki(),
        fetchEnhypenReleases(q),
      ]);
      if (wikiRes.status === 'fulfilled') setWiki(wikiRes.value);
      if (relRes.status === 'fulfilled') {
        setReleases(relRes.value);
      } else {
        setFeedError(relRes.reason?.message || 'Could not load iTunes tracks.');
      }
      if (wikiRes.status === 'rejected' && relRes.status === 'rejected') {
        setFeedError('Could not reach Wikipedia or iTunes API right now.');
      }
    } catch (err) {
      setFeedError(err.message);
    } finally {
      setFeedLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      const status = await detectBackend();
      setBackend(status);
      await loadAll('All', '');
      loadLiveUpdates('');
    })();
  }, []);

  useEffect(() => {
    if (backend.mode !== 'checking') {
      loadAll(activeTag, search);
    }
  }, [activeTag, search]);

  const currentPost = useMemo(
    () => (route.page === 'post' ? posts.find((p) => p.id === route.id) || null : null),
    [posts, route]
  );

  const totalLikes = useMemo(
    () => posts.reduce((sum, p) => sum + (p.likes || 0), 0),
    [posts]
  );

  function openWriteNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    go('/write');
  }

  function openEdit(post) {
    setEditingId(post.id);
    setForm({
      title: post.title,
      era: post.era || 'ROMANCE : UNTOLD',
      tag: post.tag || 'Fan Notes',
      member: post.member || 'All Members',
      author: post.author || 'Aaditi',
      mood: post.mood || 'warm',
      coverTone: post.coverTone || 'sage',
      coverImage: post.coverImage || '',
      summary: post.summary || '',
      content: post.content || '',
    });
    setError('');
    go('/write');
  }

  function blogAboutTrack(track) {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      title: `Listening Notes: "${track.trackName}" (${track.collectionName})`,
      era: track.collectionName || 'ROMANCE : UNTOLD',
      tag: 'Album Review',
      coverImage: track.artworkUrl100 ? track.artworkUrl100.replace('100x100bb', '600x600bb') : '',
      summary: `Released ${track.releaseDate?.slice(0, 10) || ''} · First impressions on ${track.trackName}.`,
      content: `Track: ${track.trackName}\nAlbum / EP: ${track.collectionName}\nReleased: ${track.releaseDate?.slice(0, 10) || 'Recent'}\n\nMy thoughts:\n`,
    });
    go('/write');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      if (editingId) {
        const updated = await updatePost(editingId, form);
        setEditingId(null);
        await loadAll(activeTag, search);
        go(`/post/${encodeURIComponent(updated.id)}`);
      } else {
        const created = await createPost(form);
        setForm(EMPTY_FORM);
        setActiveTag('All');
        setSearch('');
        await loadAll('All', '');
        go(`/post/${encodeURIComponent(created.id)}`);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    setError('');
    try {
      await deletePost(id);
      await loadAll(activeTag, search);
      go('/');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleLike(id) {
    try {
      const updated = await likePost(id);
      setPosts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleComment(e) {
    e.preventDefault();
    if (!currentPost) return;
    setError('');
    try {
      const updated = await addComment(currentPost.id, {
        author: commentAuthor,
        text: commentText,
      });
      setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setCommentText('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleReset() {
    setError('');
    await resetPosts();
    setActiveTag('All');
    setSearch('');
    await loadAll('All', '');
    go('/');
  }

  function togglePreview(track) {
    if (!track.previewUrl) return;
    if (playingId === track.trackId && audioRef.current) {
      audioRef.current.pause();
      setPlayingId(null);
      return;
    }
    if (audioRef.current) audioRef.current.pause();
    const audio = new Audio(track.previewUrl);
    audioRef.current = audio;
    audio.onended = () => setPlayingId(null);
    audio.play().catch(() => setPlayingId(null));
    setPlayingId(track.trackId);
  }

  const featuredPost = posts.length > 0 ? posts[0] : null;
  const remainingPosts = posts.length > 1 ? posts.slice(1) : [];

  return (
    <>
      {/* Top Editorial Navigation Bar */}
      <header className="site-header">
        <div className="header-inner">
          <button type="button" className="brand-btn" onClick={() => go('/')}>
            <span className="brand-word">ENHYPEN</span>
            <span className="brand-script">Journal</span>
          </button>

          <nav className="nav-links" aria-label="Blog navigation">
            <button
              type="button"
              className={`nav-btn ${route.page === 'home' || route.page === 'post' ? 'active' : ''}`}
              onClick={() => go('/')}
            >
              Stories
            </button>
            <button
              type="button"
              className={`nav-btn ${route.page === 'releases' ? 'active' : ''}`}
              onClick={() => go('/releases')}
            >
              Live Releases
            </button>
            <button
              type="button"
              className={`nav-btn ${route.page === 'about' ? 'active' : ''}`}
              onClick={() => go('/about')}
            >
              About
            </button>
            <button
              type="button"
              className={`nav-btn write-cta ${route.page === 'write' ? 'active' : ''}`}
              onClick={openWriteNew}
            >
              + Write Entry
            </button>
          </nav>
        </div>
      </header>

      {/* Secondary Course Links & Live Backend Strip */}
      <div className="sub-strip">
        <div className="sub-strip-inner">
          <div className="sub-links">
            <a href="../../../week15_2.html">← Back to Week 15_2</a>
            <a href="../../../capstone-enhypen-blog.html">Capstone Overview</a>
            <a href="https://aadi-eee.github.io/react-portfolio/#/" target="_blank" rel="noreferrer">
              My Portfolio ↗
            </a>
          </div>
          <span className="status-badge" role="status">
            <span className={`status-dot ${backend.mode === 'express' ? 'express' : ''}`} />
            {backend.mode === 'express'
              ? 'Live Express API + posts.json'
              : backend.mode === 'checking'
              ? 'Checking API…'
              : 'Browser Preview (localStorage)'}
          </span>
        </div>
      </div>

      {/* ==================== PAGE 1: HOME / STORIES ==================== */}
      {route.page === 'home' && (
        <main className="container">
          <section className="blog-hero">
            <div>
              <p className="kicker">Capstone Blog · React + Express + posts.json</p>
              <h1 className="hero-title">
                ENHYPEN <em>Field Notes</em>
              </h1>
              <p className="hero-desc">
                Album reviews, vampire lore breakdowns, concert diaries, and live music previews —
                an editorial fan blog built with React and an Express JSON backend.
              </p>
              <div className="hero-actions">
                <button type="button" className="btn sage" onClick={openWriteNew}>
                  Write a New Story
                </button>
                <button type="button" className="btn ghost" onClick={() => go('/releases')}>
                  Browse Live Releases →
                </button>
              </div>
            </div>

            <figure className="hero-polaroid">
              <img src="./enhypen-polaroid.jpg" alt="ENHYPEN OT7 group polaroid" />
              <figcaption>ot7 · enhypen ♡</figcaption>
            </figure>
          </section>

          <section className="feed-controls" aria-label="Filter and search stories">
            <div className="tag-row" role="group" aria-label="Filter by category">
              {TAGS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`tag-pill ${activeTag === t ? 'active' : ''}`}
                  onClick={() => setActiveTag(t)}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="search-wrap">
              <input
                className="input"
                type="search"
                placeholder="Search eras, tracks, members…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search stories"
              />
              {(search || activeTag !== 'All') && (
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => {
                    setSearch('');
                    setActiveTag('All');
                  }}
                >
                  All
                </button>
              )}
            </div>
          </section>

          {error && <div className="error-box">{error}</div>}

          {loading ? (
            <div className="empty-box">Loading stories…</div>
          ) : posts.length === 0 ? (
            <div className="empty-box">
              <p style={{ marginTop: 0 }}>No stories match this filter yet.</p>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => {
                  setActiveTag('All');
                  setSearch('');
                }}
              >
                Show all stories
              </button>
            </div>
          ) : (
            <>
              {featuredPost && (
                <article className="featured-story">
                  <button
                    type="button"
                    onClick={() => go(`/post/${encodeURIComponent(featuredPost.id)}`)}
                    style={{ padding: 0, border: 'none', background: 'none' }}
                    aria-label={`Read ${featuredPost.title}`}
                  >
                    <img
                      className="featured-cover-img"
                      src={getCoverForPost(featuredPost)}
                      alt={`${featuredPost.era} album cover`}
                    />
                  </button>

                  <div>
                    <div className="meta-line">
                      <span className="era-chip">{featuredPost.era}</span>
                      <span>{featuredPost.tag}</span>
                      <span>·</span>
                      <span>{featuredPost.createdAt}</span>
                    </div>

                    <h2 className="story-title">
                      <button
                        type="button"
                        className="title-link"
                        onClick={() => go(`/post/${encodeURIComponent(featuredPost.id)}`)}
                      >
                        {featuredPost.title}
                      </button>
                    </h2>

                    <p className="story-summary">{featuredPost.summary}</p>

                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => go(`/post/${encodeURIComponent(featuredPost.id)}`)}
                      >
                        Read full story →
                      </button>
                      <button type="button" className="like-btn" onClick={() => handleLike(featuredPost.id)}>
                        ♥ {featuredPost.likes || 0}
                      </button>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: '0.74rem', color: 'var(--muted)' }}>
                        💬 {(featuredPost.comments || []).length} · {featuredPost.member}
                      </span>
                    </div>
                  </div>
                </article>
              )}

              {remainingPosts.length > 0 && (
                <section className="articles-grid" aria-label="More stories">
                  {remainingPosts.map((post) => (
                    <article key={post.id} className="article-card">
                      <button
                        type="button"
                        className="article-cover-btn"
                        onClick={() => go(`/post/${encodeURIComponent(post.id)}`)}
                        aria-label={`Read ${post.title}`}
                      >
                        <img src={getCoverForPost(post)} alt={`${post.era} album cover`} />
                      </button>

                      <div className="article-body">
                        <div>
                          <div className="meta-line" style={{ marginBottom: 8 }}>
                            <span className="era-chip">{post.era}</span>
                            <span>{post.createdAt}</span>
                          </div>
                          <h3 className="article-title">
                            <button
                              type="button"
                              className="title-link"
                              onClick={() => go(`/post/${encodeURIComponent(post.id)}`)}
                            >
                              {post.title}
                            </button>
                          </h3>
                          <p className="article-excerpt">{post.summary}</p>
                        </div>

                        <div className="article-footer">
                          <span>{post.tag}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <button type="button" className="like-btn" onClick={() => handleLike(post.id)}>
                              ♥ {post.likes || 0}
                            </button>
                            <span>💬 {(post.comments || []).length}</span>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </section>
              )}
            </>
          )}
        </main>
      )}

      {/* ==================== PAGE 2: SINGLE ARTICLE READER ==================== */}
      {route.page === 'post' && (
        <main className="container narrow">
          {!currentPost ? (
            <div className="empty-box">
              <p style={{ marginTop: 0 }}>Story not found.</p>
              <button type="button" className="btn sm" onClick={() => go('/')}>
                ← Back to all stories
              </button>
            </div>
          ) : (
            <article className="reader-card">
              <div className="reader-top">
                <button type="button" className="btn ghost sm" onClick={() => go('/')}>
                  ← All stories
                </button>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn ghost sm" onClick={() => openEdit(currentPost)}>
                    Edit story
                  </button>
                  <button type="button" className="btn danger sm" onClick={() => handleDelete(currentPost.id)}>
                    Delete
                  </button>
                </div>
              </div>

              <div className="reader-hero">
                <img
                  className="reader-cover"
                  src={getCoverForPost(currentPost)}
                  alt={`${currentPost.era} album cover`}
                />
                <div>
                  <div className="meta-line">
                    <span className="era-chip">{currentPost.era}</span>
                    <span>{currentPost.tag}</span>
                    <span>·</span>
                    <span>{currentPost.createdAt}</span>
                  </div>
                  <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(1.7rem, 3.2vw, 2.3rem)', lineHeight: 1.15 }}>
                    {currentPost.title}
                  </h1>
                  <p style={{ margin: 0, fontFamily: 'var(--mono)', fontSize: '0.76rem', color: 'var(--muted)' }}>
                    Written by {currentPost.author} · Focus: {currentPost.member} · Mood: {currentPost.mood}
                  </p>
                </div>
              </div>

              <div className="reader-content">{currentPost.content}</div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button type="button" className="btn sage sm" onClick={() => handleLike(currentPost.id)}>
                  ♥ Like this story ({currentPost.likes || 0})
                </button>
              </div>

              <section className="comments-section" aria-label="Comments">
                <h2 style={{ margin: '0 0 14px', fontSize: '1.5rem' }}>
                  Engene Comments ({(currentPost.comments || []).length})
                </h2>

                {(currentPost.comments || []).length === 0 ? (
                  <p style={{ color: 'var(--muted)', marginTop: 0 }}>Be the first to leave a note below.</p>
                ) : (
                  (currentPost.comments || []).map((c) => (
                    <div key={c.id} className="comment-card">
                      <div className="comment-meta">
                        <strong>{c.author}</strong>
                        <span>{c.createdAt}</span>
                      </div>
                      <p style={{ margin: 0 }}>{c.text}</p>
                    </div>
                  ))
                )}

                <form
                  onSubmit={handleComment}
                  style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16 }}
                >
                  <input
                    className="input"
                    placeholder="Your name"
                    value={commentAuthor}
                    onChange={(e) => setCommentAuthor(e.target.value)}
                    style={{ minWidth: 150 }}
                  />
                  <input
                    className="input"
                    placeholder="Write a comment…"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    style={{ flex: 1, minWidth: 220 }}
                    required
                  />
                  <button type="submit" className="btn sm">Post comment</button>
                </form>
              </section>
            </article>
          )}
        </main>
      )}

      {/* ==================== PAGE 3: LIVE RELEASES (FETCH API) ==================== */}
      {route.page === 'releases' && (
        <main className="container">
          <div style={{ marginBottom: 26 }}>
            <p className="kicker">Live Fetch API · Wikipedia + iTunes Search</p>
            <h1 className="hero-title" style={{ marginBottom: 8 }}>
              ENHYPEN <em>Live Releases</em>
            </h1>
            <p style={{ margin: 0, color: 'var(--muted)', maxWidth: '58ch' }}>
              Pulled live in the browser — play 30-second song previews or turn any track into a new blog review in one click.
            </p>
          </div>

          {wiki && (
            <section className="wiki-panel" aria-label="Live Wikipedia artist profile">
              {wiki.thumbnail?.source && (
                <img src={wiki.thumbnail.source} alt="ENHYPEN Wikipedia thumbnail" />
              )}
              <div>
                <p className="kicker" style={{ marginBottom: 4 }}>
                  Wikipedia REST API · Updated {wiki.timestamp?.slice(0, 10)}
                </p>
                <h2 style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>
                  {wiki.title} — {wiki.description}
                </h2>
                <p style={{ margin: '0 0 12px', color: 'var(--muted)', fontSize: '0.98rem' }}>
                  {wiki.extract}
                </p>
                {wiki.content_urls?.desktop?.page && (
                  <a
                    className="btn ghost sm"
                    href={wiki.content_urls.desktop.page}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Read full Wikipedia page ↗
                  </a>
                )}
              </div>
            </section>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadLiveUpdates(feedQuery);
            }}
            style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 24 }}
          >
            <input
              className="input"
              type="search"
              placeholder="Search tracks e.g. Bite Me, XO, Sweet Venom…"
              value={feedQuery}
              onChange={(e) => setFeedQuery(e.target.value)}
              style={{ flex: 1, minWidth: 220 }}
              aria-label="Search live ENHYPEN tracks"
            />
            <button type="submit" className="btn sage sm">
              {feedLoading ? 'Fetching…' : 'Search / Fetch ↻'}
            </button>
            <button
              type="button"
              className={`btn sm ${feedQuery.trim() === '' ? '' : 'ghost'}`}
              onClick={() => {
                setFeedQuery('');
                loadLiveUpdates('');
              }}
            >
              All
            </button>
          </form>

          {feedError && <div className="error-box">{feedError}</div>}

          {feedLoading ? (
            <>
              <div className="loading-banner" role="status" aria-live="polite">
                <p className="loading-banner-title">✦ Tuning into ENHYPEN&rsquo;s discography… ♡</p>
                <p className="loading-banner-sub">
                  Fetching official album covers &amp; 30-second previews from iTunes — just a sec!
                </p>
              </div>
              <div className="releases-grid" aria-hidden="true">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="skeleton-tile">
                    <div className="skeleton-box" style={{ width: 68, height: 68, flex: 'none' }} />
                    <div style={{ flex: 1, display: 'grid', gap: 8 }}>
                      <div className="skeleton-box" style={{ height: 16, width: '75%' }} />
                      <div className="skeleton-box" style={{ height: 12, width: '55%' }} />
                      <div className="skeleton-box" style={{ height: 10, width: '35%' }} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : releases.length === 0 ? (
            <div className="empty-box">No matching tracks found. Try clicking All.</div>
          ) : (
            <section className="releases-grid" aria-label="Live ENHYPEN tracks">
              {releases.map((track) => (
                <article key={track.trackId} className="release-tile">
                  <div className="release-head">
                    <img src={track.artworkUrl100} alt={`${track.collectionName} cover`} />
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.15rem', lineHeight: 1.2 }}>{track.trackName}</h3>
                      <p style={{ margin: '3px 0 0', fontSize: '0.88rem', color: 'var(--muted)' }}>
                        {track.collectionName}
                      </p>
                      <p style={{ margin: '3px 0 0', fontFamily: 'var(--mono)', fontSize: '0.7rem', color: 'var(--sage)' }}>
                        {track.releaseDate?.slice(0, 10)}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {track.previewUrl && (
                      <button
                        type="button"
                        className={`btn sm ${playingId === track.trackId ? 'sage' : 'ghost'}`}
                        onClick={() => togglePreview(track)}
                      >
                        {playingId === track.trackId ? '❚❚ Pause 30s' : '▶ Play 30s'}
                      </button>
                    )}
                    <button type="button" className="btn sm" onClick={() => blogAboutTrack(track)}>
                      + Write review
                    </button>
                  </div>
                </article>
              ))}
            </section>
          )}
        </main>
      )}

      {/* ==================== PAGE 4: WRITE / EDIT STORY ==================== */}
      {route.page === 'write' && (
        <main className="container narrow">
          <div className="editor-card">
            <div className="reader-top" style={{ marginBottom: 18 }}>
              <div>
                <p className="kicker" style={{ marginBottom: 2 }}>
                  {editingId ? 'PATCH /api/posts/:id' : 'POST /api/posts'}
                </p>
                <h1 style={{ margin: 0, fontSize: '2rem' }}>
                  {editingId ? 'Edit Story' : 'Write a New Story'}
                </h1>
              </div>
              <button type="button" className="btn ghost sm" onClick={() => go('/')}>
                Cancel
              </button>
            </div>

            {error && <div className="error-box">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="f-title">Title *</label>
                  <input
                    id="f-title"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Brought The Heat Back Live Stage"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="f-era">Album / Era</label>
                  <select
                    id="f-era"
                    value={form.era}
                    onChange={(e) => setForm({ ...form, era: e.target.value, coverImage: '' })}
                  >
                    {ERAS.map((era) => (
                      <option key={era} value={era}>{era}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="f-tag">Category</label>
                  <select
                    id="f-tag"
                    value={form.tag}
                    onChange={(e) => setForm({ ...form, tag: e.target.value })}
                  >
                    {TAGS.filter((t) => t !== 'All').map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="f-member">Member Focus</label>
                  <input
                    id="f-member"
                    value={form.member}
                    onChange={(e) => setForm({ ...form, member: e.target.value })}
                    placeholder="e.g. Jungwon & Sunoo"
                  />
                </div>
                <div className="field">
                  <label htmlFor="f-mood">Mood</label>
                  <input
                    id="f-mood"
                    value={form.mood}
                    onChange={(e) => setForm({ ...form, mood: e.target.value })}
                    placeholder="e.g. dreamy"
                  />
                </div>
                <div className="field">
                  <label htmlFor="f-author">Author</label>
                  <input
                    id="f-author"
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                  />
                </div>
              </div>

              <div className="field" style={{ marginBottom: 14 }}>
                <label htmlFor="f-summary">Short Excerpt (optional)</label>
                <input
                  id="f-summary"
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  placeholder="One-sentence preview shown on the home page"
                />
              </div>

              <div className="field" style={{ marginBottom: 20 }}>
                <label htmlFor="f-content">Story Content *</label>
                <textarea
                  id="f-content"
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="Write your album review, concert diary, or lore notes…"
                  required
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img
                    src={getCoverForPost(form)}
                    alt="Selected era cover preview"
                    style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--line)' }}
                  />
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '0.74rem', color: 'var(--muted)' }}>
                    Cover preview: {form.era}
                  </span>
                </div>
                <button type="submit" className="btn sage">
                  {editingId ? 'Save Changes' : 'Publish Story'}
                </button>
              </div>
            </form>
          </div>
        </main>
      )}

      {/* ==================== PAGE 5: ABOUT / JOURNAL KEEPSAKES ==================== */}
      {route.page === 'about' && (
        <main className="container">
          <div className="about-grid">
            <div>
              <div className="gingham-card">
                <p style={{ margin: 0, fontFamily: 'var(--mono)', fontSize: '0.7rem', letterSpacing: '0.16em' }}>
                  ENGENE ARCHIVE
                </p>
                <h2>Enhypen Journal</h2>
                <p style={{ margin: 0, letterSpacing: '0.28em', fontSize: '0.95rem' }}>2 0 2 6</p>
              </div>

              <figure className="hero-polaroid" style={{ transform: 'rotate(-1.2deg)' }}>
                <img src="./enhypen-polaroid.jpg" alt="ENHYPEN OT7 group polaroid" />
                <figcaption>ot7 · enhypen ♡</figcaption>
              </figure>
            </div>

            <div>
              <div className="info-card">
                <p className="kicker">Journal Info</p>
                <div className="owner-row">
                  <span style={{ color: 'var(--muted)' }}>This journal belongs to:</span>
                  <span className="owner-name">Aaditi</span>
                </div>
                <div className="owner-row">
                  <span style={{ color: 'var(--muted)' }}>Theme:</span>
                  <span>ENHYPEN Eras &amp; Tour Diary</span>
                </div>
                <div className="owner-row">
                  <span style={{ color: 'var(--muted)' }}>Published stories / likes:</span>
                  <span>{posts.length} stories · ♥ {totalLikes}</span>
                </div>
                <div className="owner-row">
                  <span style={{ color: 'var(--muted)' }}>Storage:</span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '0.8rem' }}>
                    {backend.mode === 'express' ? 'Express API + posts.json' : 'Browser localStorage'}
                  </span>
                </div>
              </div>

              <div className="info-card">
                <p className="kicker">Members</p>
                <div className="member-list">
                  {MEMBERS.map((m) => (
                    <span key={m} className="member-pill">{m}</span>
                  ))}
                </div>
              </div>

              <div className="info-card">
                <p className="kicker">Demo Controls</p>
                <p style={{ marginTop: 0, color: 'var(--muted)' }}>
                  Want to restore the four starter ENHYPEN stories? This resets <code>posts.json</code> (or local preview storage).
                </p>
                <button type="button" className="btn ghost sm" onClick={handleReset}>
                  Reset starter stories
                </button>
              </div>
            </div>
          </div>
        </main>
      )}

      <footer className="site-footer">
        ENHYPEN Digital Journal · Week 15 Capstone (React + Express + posts.json) · Built by Aaditi
      </footer>
    </>
  );
}
