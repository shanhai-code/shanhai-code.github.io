const CACHE_KEY = 'shanhai_github_cache_v1';
const CACHE_TTL = 10 * 60 * 1000;

export async function fetchGitHubProfile(username) {
  try {
    const cachedRaw = sessionStorage.getItem(CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (Date.now() - cached.ts < CACHE_TTL) {
        return cached.data;
      }
    }

    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${username}`),
      fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=6`),
    ]);

    if (!userRes.ok) {
      throw new Error(`GitHub user fetch failed: ${userRes.status}`);
    }

    const user = await userRes.json();
    const repos = reposRes.ok ? await reposRes.json() : [];
    const totalStars = Array.isArray(repos)
      ? repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0)
      : 0;

    const data = {
      ok: true,
      avatar: user.avatar_url,
      publicRepos: user.public_repos ?? 0,
      followers: user.followers ?? 0,
      totalStars,
      repos: Array.isArray(repos)
        ? repos.map((r) => ({
            name: r.name,
            url: r.html_url,
            stars: r.stargazers_count || 0,
            lang: r.language || 'Web',
            desc: r.description || '山海星图探索作品',
          }))
        : [],
    };

    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
    return data;
  } catch {
    return {
      ok: false,
      avatar: `https://github.com/${username}.png`,
      publicRepos: '--',
      followers: '--',
      totalStars: '--',
      repos: [],
    };
  }
}
