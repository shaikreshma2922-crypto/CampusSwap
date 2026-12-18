import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  INITIAL_CONVERSATIONS,
  INITIAL_REPORTS,
  INITIAL_REQUESTS,
  SAMPLE_PRODUCTS,
  SAMPLE_USERS,
} from '../data/sampleData';
import { supabase } from '../supabase';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { authService } from '../services/authService';
import { mapProductRow, productService } from '../services/productService';
import { mapRequestRow, requestService } from '../services/requestService';
import { wishlistService } from '../services/wishlistService';
import { chatService } from '../services/chatService';
import { mapProfileRowToUser, profileService } from '../services/profileService';
import { adminService } from '../services/adminService';

const AppContext = createContext(null);

const STORAGE_KEY = 'campusswap_demo_state_v1';

function loadSavedState() {
  if (isSupabaseConfigured) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AppProvider({ children }) {
  const saved = useMemo(() => loadSavedState(), []);

  const [users, setUsers] = useState(() =>
    isSupabaseConfigured ? [] : saved?.users || SAMPLE_USERS
  );
  const [currentUserId, setCurrentUserId] = useState(() =>
    isSupabaseConfigured ? null : saved?.currentUserId ?? 'student-1'
  );
  const [products, setProducts] = useState(() =>
    isSupabaseConfigured ? [] : saved?.products || SAMPLE_PRODUCTS
  );
  const [wishlistIds, setWishlistIds] = useState(() =>
    isSupabaseConfigured ? [] : saved?.wishlistIds || ['prod-101', 'prod-102']
  );
  const [requests, setRequests] = useState(() =>
    isSupabaseConfigured ? [] : saved?.requests || INITIAL_REQUESTS
  );
  const [conversations, setConversations] = useState(() =>
    isSupabaseConfigured ? [] : saved?.conversations || INITIAL_CONVERSATIONS
  );
  const [reports, setReports] = useState(() =>
    isSupabaseConfigured ? [] : saved?.reports || INITIAL_REPORTS
  );
  const [searchHistory, setSearchHistory] = useState(
    () => saved?.searchHistory || ['java', 'calculator', 'python']
  );
  const [supabaseUser, setSupabaseUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [dataLoading, setDataLoading] = useState(isSupabaseConfigured);
  const [dataError, setDataError] = useState(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState(null);
  const [toast, setToast] = useState(null);

  const activeHydrationRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3600 ? null : prev));
    }, 3800);
  }, []);

  const dismissToast = () => setToast(null);

  const loadPublicProducts = useCallback(async () => {
    if (!isSupabaseConfigured) return [];
    const res = await productService.fetchProducts();
    const fetched = res.data || [];
    setProducts(fetched);
    return fetched;
  }, []);

  const refreshAdminOverview = useCallback(async () => {
    if (!isSupabaseConfigured) return null;
    setAdminLoading(true);
    setAdminError(null);
    try {
      const overviewRes = await adminService.fetchOverview();
      if (overviewRes.data) {
        setUsers(overviewRes.data.users);
        setProducts(overviewRes.data.products);
        setRequests(overviewRes.data.requests);
        setReports(overviewRes.data.reports);
      }
      return overviewRes.data;
    } catch (err) {
      const msg = err?.message || 'Failed to load admin overview from Supabase.';
      setAdminError(msg);
      showToast(msg, 'error');
      throw err;
    } finally {
      setAdminLoading(false);
    }
  }, [showToast]);

  const loadAuthenticatedUserData = useCallback(
    async (userObj) => {
      if (!isSupabaseConfigured || !userObj?.id) return;
      setDataLoading(true);
      setDataError(null);
      try {
        const fetchedProducts = await loadPublicProducts();
        const [wishlistRes, requestsRes, convsRes] = await Promise.all([
          wishlistService.fetchWishlist(userObj.id),
          requestService.fetchRequests(userObj.id, fetchedProducts),
          chatService.fetchConversations(userObj.id, fetchedProducts),
        ]);

        setWishlistIds(wishlistRes.data || []);
        setRequests(requestsRes.data || []);
        setConversations(convsRes.data || []);

        if (userObj.role === 'admin') {
          await refreshAdminOverview();
        }
      } catch (err) {
        const msg = err?.message || 'Failed to load CampusSwap data from Supabase.';
        console.error('Supabase data load error:', msg);
        setDataError(msg);
        showToast(msg, 'error');
      } finally {
        setDataLoading(false);
      }
    },
    [loadPublicProducts, refreshAdminOverview, showToast]
  );

  const hydrateSupabaseUser = useCallback(
    async (authUser) => {
      if (!authUser) {
        activeHydrationRef.current = null;
        setSupabaseUser(null);
        setWishlistIds([]);
        setRequests([]);
        setConversations([]);
        setReports([]);
        setUsers([]);
        return null;
      }

      if (activeHydrationRef.current === authUser.id) {
        return null;
      }
      activeHydrationRef.current = authUser.id;

      let mappedUser;
      try {
        let row = await profileService.getProfile(authUser.id);
        if (!row) {
          const meta = authUser.user_metadata || {};
          const created = await profileService.updateProfile(authUser.id, {
            fullName: meta.full_name || authUser.email?.split('@')[0] || 'Student',
            collegeEmail: authUser.email || '',
            collegeName: meta.college_name || '',
            studentId: meta.student_id || '',
            bio: '',
            interests: [],
          });
          row = created.data;
        }
        mappedUser = mapProfileRowToUser(row, authUser);
        setSupabaseUser(mappedUser);
      } catch (err) {
        console.error('Supabase profile sync error:', err?.message || err);
        mappedUser = mapProfileRowToUser(null, authUser);
        setSupabaseUser(mappedUser);
      }

      await loadAuthenticatedUserData(mappedUser);
      return mappedUser;
    },
    [loadAuthenticatedUserData]
  );

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      setDataLoading(false);
      return undefined;
    }

    let mounted = true;

    const initSupabase = async () => {
      try {
        const [{ data: sessionData }] = await Promise.all([
          supabase.auth.getSession(),
          loadPublicProducts().catch((err) => {
            console.error('Failed to load initial products:', err?.message || err);
            if (mounted) setDataError(err?.message || 'Failed to load products.');
          }),
        ]);

        if (!mounted) return;
        if (sessionData?.session?.user) {
          await hydrateSupabaseUser(sessionData.session.user);
        }
      } finally {
        if (mounted) {
          setAuthLoading(false);
          setDataLoading(false);
        }
      }
    };

    initSupabase();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'INITIAL_SESSION') return;

      if (session?.user) {
        hydrateSupabaseUser(session.user);
      } else {
        activeHydrationRef.current = null;
        setSupabaseUser(null);
        setWishlistIds([]);
        setRequests([]);
        setConversations([]);
        setReports([]);
        setUsers([]);
        loadPublicProducts().catch(() => {});
      }
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, [hydrateSupabaseUser, loadPublicProducts]);

  const currentUser = useMemo(() => {
    if (isSupabaseConfigured) {
      return supabaseUser;
    }
    return users.find((u) => u.id === currentUserId) || null;
  }, [supabaseUser, users, currentUserId]);

  // Persist demo state to localStorage only in Demo Mode
  useEffect(() => {
    if (isSupabaseConfigured) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          users,
          currentUserId,
          products,
          wishlistIds,
          requests,
          conversations,
          reports,
          searchHistory,
        })
      );
    } catch {
      // Ignore storage quota warnings in demo mode
    }
  }, [users, currentUserId, products, wishlistIds, requests, conversations, reports, searchHistory]);

  const recordSearchTerm = (term) => {
    const cleaned = term.trim();
    if (!cleaned || cleaned.length < 2) return;
    setSearchHistory((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase());
      return [cleaned, ...filtered].slice(0, 8);
    });
  };

  // Auth actions
  const loginDemoUser = async ({ email, password, quickRole }) => {
    if (isSupabaseConfigured) {
      if (quickRole) {
        throw new Error('Demo quick login is disabled when Supabase is configured. Please sign in with your account.');
      }
      const { user } = await authService.login({ email, password });
      activeHydrationRef.current = null;
      const hydrated = await hydrateSupabaseUser(user);
      showToast(`Welcome back, ${hydrated?.fullName || hydrated?.collegeEmail || email}!`);
      return hydrated;
    }

    if (quickRole === 'admin') {
      const admin = users.find((u) => u.role === 'admin');
      if (admin) {
        setCurrentUserId(admin.id);
        showToast(`Signed in as ${admin.fullName} (Admin Demo Mode)`);
        return admin;
      }
    }

    const matched = users.find(
      (u) => u.collegeEmail.toLowerCase() === email.trim().toLowerCase()
    );
    if (!matched) {
      throw new Error('No student account found with that college email.');
    }
    if (matched.isSuspended) {
      throw new Error('This account has been suspended by campus moderation.');
    }
    setCurrentUserId(matched.id);
    showToast(`Welcome back, ${matched.fullName}!`);
    return matched;
  };

  const registerStudent = async (formData) => {
    const email = (formData.email || formData.collegeEmail || '').trim().toLowerCase();
    const fullName = formData.fullName.trim();
    const collegeName = (formData.collegeName || '').trim();
    const studentId = (formData.studentId || '').trim();

    if (isSupabaseConfigured) {
      const result = await authService.registerStudent({
        fullName,
        email,
        collegeName,
        studentId,
        password: formData.password,
      });

      if (result.user?.id && result.session) {
        const savedRes = await profileService.updateProfile(result.user.id, {
          fullName,
          collegeEmail: email,
          collegeName,
          studentId,
          bio: '',
          interests: [],
        });
        const mapped = mapProfileRowToUser(savedRes.data, result.user);
        setSupabaseUser(mapped);
        await loadAuthenticatedUserData(mapped);
        showToast(result.message || 'Student account created!');
        return { user: mapped, result };
      }

      showToast(result.message || 'Account created! Please verify your email.');
      return { user: mapProfileRowToUser(null, result.user), result };
    }

    const existing = users.find((u) => u.collegeEmail.toLowerCase() === email);
    if (existing) {
      throw new Error('An account with this email already exists.');
    }

    const result = await authService.registerStudent({
      fullName,
      email,
      collegeName,
      studentId,
      password: formData.password,
    });
    const newUser = {
      id: result.user?.id || `student-${Date.now()}`,
      fullName,
      collegeEmail: email,
      collegeName: collegeName || 'CampusSwap Student',
      studentId,
      role: 'student',
      isVerified: false,
      isSuspended: false,
      bio: '',
      interests: [],
      joinedAt: new Date().toISOString().slice(0, 10),
    };

    setUsers((prev) => [newUser, ...prev]);
    setCurrentUserId(newUser.id);
    showToast(result.message || 'Account created!');
    return { user: newUser, result };
  };

  const logout = async () => {
    await authService.logout();
    activeHydrationRef.current = null;
    setSupabaseUser(null);
    setCurrentUserId(null);
    if (isSupabaseConfigured) {
      setWishlistIds([]);
      setRequests([]);
      setConversations([]);
      setReports([]);
      setUsers([]);
    }
    showToast('Signed out of CampusSwap.', 'info');
  };

  const loadCurrentProfile = async () => {
    if (!isSupabaseConfigured) {
      return currentUser;
    }
    const {
      data: { user: authUser },
      error,
    } = await supabase.auth.getUser();
    if (error) throw error;
    if (!authUser) {
      throw new Error('Please sign in with your Supabase Auth account to load your saved profile.');
    }
    const row = await profileService.getProfile(authUser.id);
    const mapped = mapProfileRowToUser(row, authUser);
    setSupabaseUser(mapped);
    return mapped;
  };

  const updateProfile = async (updates) => {
    if (isSupabaseConfigured) {
      const {
        data: { user: authUser },
        error,
      } = await supabase.auth.getUser();
      if (error) throw error;
      if (!authUser) {
        throw new Error('Please sign in with your Supabase Auth account before saving your profile.');
      }

      const res = await profileService.updateProfile(authUser.id, {
        ...updates,
        collegeEmail: authUser.email,
      });
      const mapped = mapProfileRowToUser(res.data, authUser);
      setSupabaseUser(mapped);
      showToast('Profile details saved to Supabase.');
      return mapped;
    }

    if (!currentUser) return null;
    await profileService.updateProfile(currentUser.id, updates);
    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, ...updates } : u))
    );
    showToast('Profile details updated.');
    return { ...currentUser, ...updates };
  };

  // Product actions
  const addProduct = async (productData) => {
    if (!currentUser) {
      throw new Error('Please sign in to list an item.');
    }

    const payload = {
      sellerId: currentUser.id,
      sellerName: currentUser.fullName,
      collegeName: currentUser.collegeName || 'CampusSwap Member',
      location: productData.location || `${currentUser.collegeName || 'Campus'} Campus`,
      title: productData.title.trim(),
      category: productData.category,
      description: productData.description.trim(),
      price: productData.exchangeOnly ? 0 : Number(productData.price) || 0,
      originalPrice: productData.originalPrice ? Number(productData.originalPrice) : null,
      condition: productData.condition,
      images: productData.images,
      exchangeAvailable: Boolean(productData.exchangeAvailable || productData.exchangeOnly),
      preferredExchange: productData.preferredExchange?.trim() || '',
      status: 'active',
      featured: false,
      createdAt: new Date().toISOString(),
    };

    if (isSupabaseConfigured) {
      const res = await productService.createProduct(payload);
      const createdProduct = mapProductRow(res.data, {
        full_name: currentUser.fullName,
        college_name: currentUser.collegeName,
        is_verified: currentUser.isVerified,
      });
      setProducts((prev) => [createdProduct, ...prev]);
      showToast('Listing published to CampusSwap Marketplace!');
      return createdProduct;
    }

    const newProduct = { ...payload, id: `prod-${Date.now()}` };
    await productService.createProduct(newProduct);
    setProducts((prev) => [newProduct, ...prev]);
    showToast('Listing published to CampusSwap Marketplace!');
    return newProduct;
  };

  const updateProduct = async (productId, productData) => {
    if (!currentUser) {
      throw new Error('Please sign in to edit your listing.');
    }

    const existing = products.find((p) => p.id === productId);
    if (!existing || existing.sellerId !== currentUser.id) {
      throw new Error('Only the product owner can edit this listing.');
    }

    const normalizedPrice = Number(productData.price) || 0;
    const dbUpdates = {
      title: productData.title.trim(),
      description: productData.description.trim(),
      category: productData.category,
      price: normalizedPrice,
      condition: productData.condition,
      location: productData.location.trim() || existing.location,
      exchange_available: Boolean(productData.exchangeAvailable),
      preferred_exchange: productData.exchangeAvailable
        ? productData.preferredExchange?.trim() || ''
        : '',
      images: productData.images,
    };

    try {
      const res = await productService.updateProduct(productId, dbUpdates, currentUser.id);

      if (isSupabaseConfigured) {
        await loadPublicProducts();
        showToast('Listing updated successfully!');
        return mapProductRow(res.data, {
          full_name: currentUser.fullName,
          college_name: currentUser.collegeName,
          is_verified: currentUser.isVerified,
        });
      }

      const updatedLocal = {
        ...existing,
        title: dbUpdates.title,
        description: dbUpdates.description,
        category: dbUpdates.category,
        price: normalizedPrice,
        condition: dbUpdates.condition,
        location: dbUpdates.location,
        exchangeAvailable: dbUpdates.exchange_available,
        preferredExchange: dbUpdates.preferred_exchange,
        images: dbUpdates.images,
      };
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? updatedLocal : p))
      );
      showToast('Listing updated successfully!');
      return updatedLocal;
    } catch (err) {
      const msg = err?.message || 'Failed to update product listing.';
      showToast(msg, 'error');
      throw err;
    }
  };

  const updateProductStatus = async (productId, status) => {
    try {
      if (isSupabaseConfigured && status === 'removed') {
        await productService.deleteProduct(productId);
      } else {
        await productService.updateProduct(productId, { status });
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, status } : p))
      );
      showToast(`Listing marked as ${status}.`);
    } catch (err) {
      showToast(err?.message || 'Failed to update listing status.', 'error');
      throw err;
    }
  };

  // Wishlist actions
  const toggleWishlist = async (productId) => {
    if (!currentUser) {
      showToast('Please sign in to save items to your wishlist.', 'error');
      return;
    }
    const exists = wishlistIds.includes(productId);
    try {
      if (exists) {
        await wishlistService.removeFromWishlist(currentUser.id, productId);
        setWishlistIds((prev) => prev.filter((id) => id !== productId));
        showToast('Removed from wishlist.', 'info');
      } else {
        await wishlistService.addToWishlist(currentUser.id, productId);
        setWishlistIds((prev) => [productId, ...prev]);
        showToast('Saved to your wishlist!');
      }
    } catch (err) {
      showToast(err?.message || 'Could not update wishlist.', 'error');
    }
  };

  // Request actions
  const createRequest = async ({ product, requestType, offeredItem = '', message = '' }) => {
    if (!currentUser) {
      throw new Error('Please sign in to send requests.');
    }
    if (product.sellerId === currentUser.id) {
      throw new Error('You cannot send a request on your own listing.');
    }

    const requestPayload = {
      productId: product.id,
      productTitle: product.title,
      buyerId: currentUser.id,
      buyerName: currentUser.fullName,
      buyerCollege: currentUser.collegeName,
      sellerId: product.sellerId,
      sellerName: product.sellerName,
      requestType,
      offeredItem,
      message,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    const res = await requestService.createRequest(requestPayload);

    const createdReq = isSupabaseConfigured
      ? mapRequestRow(
          res.data,
          { [product.id]: product },
          {
            [currentUser.id]: {
              full_name: currentUser.fullName,
              college_name: currentUser.collegeName,
            },
            [product.sellerId]: {
              full_name: product.sellerName,
              college_name: product.collegeName,
            },
          }
        )
      : { ...requestPayload, id: `req-${Date.now()}` };

    setRequests((prev) => [createdReq, ...prev]);
    showToast(
      requestType === 'exchange'
        ? 'Exchange proposal sent to seller!'
        : 'Purchase request sent to seller!'
    );
    return createdReq;
  };

  const updateRequestStatus = async (requestId, status) => {
    try {
      await requestService.updateRequestStatus(requestId, status);
      setRequests((prev) =>
        prev.map((req) => (req.id === requestId ? { ...req, status } : req))
      );
      showToast(`Request marked as ${status}.`);
    } catch (err) {
      showToast(err?.message || 'Unable to update request status.', 'error');
      throw err;
    }
  };

  // Chat actions
  const startOrOpenConversation = async (product) => {
    if (!currentUser) {
      showToast('Please sign in to message sellers.', 'error');
      return null;
    }
    if (product.sellerId === currentUser.id) {
      showToast('This is your own listing.', 'info');
      return null;
    }

    const existing = conversations.find(
      (c) =>
        c.participants.includes(currentUser.id) &&
        c.participants.includes(product.sellerId) &&
        c.productId === product.id
    );

    if (existing) return existing.id;

    if (isSupabaseConfigured) {
      try {
        const res = await chatService.createOrGetConversation({
          productId: product.id,
          participantOne: currentUser.id,
          participantTwo: product.sellerId,
          productsList: products,
        });
        const conv = res.data;
        if (!conv) return null;

        setConversations((prev) => {
          const already = prev.some((item) => item.id === conv.id);
          return already ? prev : [conv, ...prev];
        });
        return conv.id;
      } catch (err) {
        showToast(err?.message || 'Could not start conversation.', 'error');
        return null;
      }
    }

    const newConv = {
      id: `conv-${Date.now()}`,
      productId: product.id,
      productTitle: product.title,
      participants: [currentUser.id, product.sellerId],
      participantNames: {
        [currentUser.id]: currentUser.fullName,
        [product.sellerId]: product.sellerName,
      },
      participantColleges: {
        [currentUser.id]: currentUser.collegeName,
        [product.sellerId]: product.collegeName,
      },
      messages: [],
    };

    setConversations((prev) => [newConv, ...prev]);
    return newConv.id;
  };

  const appendRealtimeMessage = useCallback((conversationId, newMessage) => {
    if (!conversationId || !newMessage?.id) return;
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== conversationId) return conv;
        const exists = conv.messages.some((m) => m.id === newMessage.id);
        if (exists) return conv;
        return { ...conv, messages: [...conv.messages, newMessage] };
      })
    );
  }, []);

  const sendMessage = async (conversationId, content) => {
    if (!currentUser || !content.trim()) return;
    try {
      const res = await chatService.sendMessage({
        conversationId,
        senderId: currentUser.id,
        content: content.trim(),
      });
      appendRealtimeMessage(conversationId, res.data);
    } catch (err) {
      showToast(err?.message || 'Failed to send message.', 'error');
      throw err;
    }
  };

  // Reporting & Admin moderation
  const reportProduct = async (product, reason, details) => {
    try {
      if (isSupabaseConfigured) {
        if (!currentUser) {
          showToast('Please sign in to report a listing.', 'error');
          return;
        }
        const res = await adminService.createReport({
          productId: product.id,
          reporterId: currentUser.id,
          reason,
          details,
        });
        setReports((prev) => [
          {
            id: res.data.id,
            productId: product.id,
            productTitle: product.title,
            reporterName: currentUser.fullName,
            reason,
            details,
            status: res.data.status || 'Pending',
            createdAt: res.data.created_at,
          },
          ...prev,
        ]);
        showToast('Listing reported for campus moderator review.', 'info');
        return;
      }

      const newReport = {
        id: `rep-${Date.now()}`,
        productId: product.id,
        productTitle: product.title,
        reporterName: currentUser?.fullName || 'Anonymous Student',
        reason,
        details,
        status: 'Pending',
        createdAt: new Date().toISOString(),
      };
      setReports((prev) => [newReport, ...prev]);
      showToast('Listing reported for campus moderator review.', 'info');
    } catch (err) {
      showToast(err?.message || 'Could not submit report.', 'error');
    }
  };

  const adminToggleVerifyUser = async (userId) => {
    if (!currentUser || currentUser.role !== 'admin') {
      const msg = 'Unauthorized: Admin access required.';
      showToast(msg, 'error');
      throw new Error(msg);
    }

    const target = users.find((u) => u.id === userId);
    const nextVerified = !target?.isVerified;
    try {
      let updatedUser = null;
      if (isSupabaseConfigured) {
        const res = await adminService.toggleVerifyUser(userId, nextVerified);
        updatedUser = res.data;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? updatedUser || { ...u, isVerified: nextVerified }
            : u
        )
      );
      showToast(
        nextVerified
          ? 'Student verified successfully.'
          : 'Student verification removed.'
      );
    } catch (err) {
      const msg = err?.message || 'Failed to update verification status.';
      setAdminError(msg);
      showToast(msg, 'error');
      throw err;
    }
  };

  const adminToggleSuspendUser = async (userId) => {
    if (!currentUser || currentUser.role !== 'admin') {
      const msg = 'Unauthorized: Admin access required.';
      showToast(msg, 'error');
      throw new Error(msg);
    }
    if (userId === currentUser.id) {
      const msg = 'You cannot suspend your own active admin account.';
      showToast(msg, 'error');
      throw new Error(msg);
    }

    const target = users.find((u) => u.id === userId);
    const nextSuspended = !target?.isSuspended;
    try {
      let updatedUser = null;
      if (isSupabaseConfigured) {
        const res = await adminService.toggleSuspendUser(userId, nextSuspended);
        updatedUser = res.data;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? updatedUser || { ...u, isSuspended: nextSuspended }
            : u
        )
      );
      showToast(
        nextSuspended ? 'User account suspended.' : 'User account restored.',
        'info'
      );
    } catch (err) {
      const msg = err?.message || 'Failed to update user access.';
      setAdminError(msg);
      showToast(msg, 'error');
      throw err;
    }
  };

  const adminRemoveProduct = async (productId) => {
    if (!currentUser || currentUser.role !== 'admin') {
      const msg = 'Unauthorized: Admin access required.';
      showToast(msg, 'error');
      throw new Error(msg);
    }
    try {
      await adminService.removeListing(productId);
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, status: 'removed' } : p))
      );
      setReports((prev) =>
        prev.map((r) => (r.productId === productId ? { ...r, status: 'Resolved' } : r))
      );
      showToast('Listing removed by admin moderation.', 'info');
    } catch (err) {
      showToast(err?.message || 'Failed to remove listing.', 'error');
    }
  };

  const adminResolveReport = async (reportId, status = 'Resolved') => {
    if (!currentUser || currentUser.role !== 'admin') {
      const msg = 'Unauthorized: Admin access required.';
      showToast(msg, 'error');
      throw new Error(msg);
    }
    try {
      const res = await adminService.resolveReport(reportId, status);
      const finalStatus = res.status || status;

      if (isSupabaseConfigured) {
        const refreshed = await adminService.fetchReports();
        if (refreshed.data) {
          setReports(refreshed.data);
        }
      } else {
        setReports((prev) =>
          prev.map((r) => (r.id === reportId ? { ...r, status: finalStatus } : r))
        );
      }

      showToast(`Report marked as ${finalStatus}.`);
      return finalStatus;
    } catch (err) {
      const msg = err?.message || 'Failed to update report.';
      setAdminError(msg);
      showToast(msg, 'error');
      throw err;
    }
  };

  const resetDemoData = async () => {
    if (isSupabaseConfigured) {
      if (currentUser) {
        await loadAuthenticatedUserData(currentUser);
      } else {
        await loadPublicProducts();
      }
      showToast('Refreshed live Supabase data.', 'info');
      return;
    }

    localStorage.removeItem(STORAGE_KEY);
    setUsers(SAMPLE_USERS);
    setCurrentUserId('student-1');
    setProducts(SAMPLE_PRODUCTS);
    setWishlistIds(['prod-101', 'prod-102']);
    setRequests(INITIAL_REQUESTS);
    setConversations(INITIAL_CONVERSATIONS);
    setReports(INITIAL_REPORTS);
    setSearchHistory(['java', 'calculator', 'python']);
    showToast('Demo data reset to defaults.', 'info');
  };

  const value = {
    isSupabaseConfigured,
    isSupabaseAuthenticated: Boolean(supabaseUser),
    authLoading,
    dataLoading,
    dataError,
    adminLoading,
    adminError,
    refreshAdminOverview,
    users,
    currentUser,
    products: products.filter((p) => p.status !== 'removed'),
    allProductsIncludingRemoved: products,
    wishlistIds,
    requests,
    conversations,
    reports,
    searchHistory,
    toast,
    dismissToast,
    showToast,
    recordSearchTerm,
    loginDemoUser,
    registerStudent,
    logout,
    loadCurrentProfile,
    updateProfile,
    addProduct,
    updateProduct,
    updateProductStatus,
    toggleWishlist,
    createRequest,
    updateRequestStatus,
    startOrOpenConversation,
    sendMessage,
    appendRealtimeMessage,
    reportProduct,
    adminToggleVerifyUser,
    adminToggleSuspendUser,
    adminRemoveProduct,
    adminResolveReport,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
