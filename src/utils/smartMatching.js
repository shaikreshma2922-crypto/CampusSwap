/**
 * Rule-based Smart Product Matching engine.
 * Scores products using:
 * 1. User's declared profile interests & search history keywords
 * 2. Mutual exchange compatibility with user's active listings / preferred exchange items
 * 3. Category overlap with user's wishlist
 */

function tokenize(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s+#]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

export function getSmartRecommendations({
  products = [],
  currentUser,
  searchHistory = [],
  wishlistIds = [],
  limit = 4,
}) {
  const userId = currentUser?.id;
  const userInterests = (currentUser?.interests || []).flatMap(tokenize);
  const searchTokens = searchHistory.flatMap(tokenize);
  const myListings = products.filter((p) => p.sellerId === userId && p.status === 'active');

  const myDesiredExchangeTokens = myListings.flatMap((p) =>
    tokenize(p.preferredExchange || '')
  );

  const wishlistCategories = new Set(
    products
      .filter((p) => wishlistIds.includes(p.id))
      .map((p) => p.category)
  );

  const scored = products
    .filter((p) => p.status === 'active' && p.sellerId !== userId)
    .map((product) => {
      let score = 0;
      const reasons = [];

      const productTextTokens = new Set([
        ...tokenize(product.title),
        ...tokenize(product.description),
        ...tokenize(product.category),
      ]);
      const productPreferredTokens = new Set(tokenize(product.preferredExchange || ''));

      // 1. Search interest matches
      const matchedSearch = searchTokens.filter((tok) => productTextTokens.has(tok));
      if (matchedSearch.length > 0) {
        score += matchedSearch.length * 4;
        reasons.push(`Matches search "${matchedSearch[0]}"`);
      }

      // 2. Profile interest matches
      const matchedInterests = userInterests.filter((tok) => productTextTokens.has(tok));
      if (matchedInterests.length > 0) {
        score += matchedInterests.length * 3;
        reasons.push(`Matches your interest: ${matchedInterests[0]}`);
      }

      // 3. Exchange compatibility with user's listings
      if (product.exchangeAvailable) {
        for (const myItem of myListings) {
          const myTitleTokens = tokenize(myItem.title);
          const sellerWantsMine = myTitleTokens.some((tok) => productPreferredTokens.has(tok));
          const iWantTheirs = myDesiredExchangeTokens.some((tok) => productTextTokens.has(tok));

          if (sellerWantsMine || iWantTheirs) {
            score += 8;
            reasons.push(`Swap match for "${myItem.title.slice(0, 26)}"`);
            break;
          }
        }
      }

      // 4. Wishlist category affinity
      if (wishlistCategories.has(product.category)) {
        score += 2;
        if (reasons.length === 0) {
          reasons.push(`Similar to saved ${product.category}`);
        }
      }

      // 5. Same campus boost
      if (currentUser?.collegeName && product.collegeName === currentUser.collegeName) {
        score += 2;
        if (reasons.length === 0) {
          reasons.push(`On your campus (${product.collegeName})`);
        }
      }

      // Fallback relevance for fresh visitors
      if (score === 0 && product.exchangeAvailable) {
        score += 1;
        reasons.push('Open to Money-Free Exchange');
      }

      return {
        product,
        score,
        matchReason: reasons[0] || `Popular in ${product.category}`,
      };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit);
}
