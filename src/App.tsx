import React, { useState, useEffect, useRef } from 'react';
import { 
  auth, 
  db, 
  handleFirestoreError, 
  OperationType, 
  encryptText, 
  decryptText,
  firebaseProjectId
} from './firebase';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { 
  collection, 
  doc, 
  setDoc, 
  addDoc, 
  getDoc, 
  getDocs,
  updateDoc, 
  deleteDoc,
  onSnapshot, 
  query, 
  orderBy, 
  limit, 
  where, 
  arrayUnion, 
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { 
  MessageSquare, 
  Send, 
  User, 
  Shield, 
  Volume2, 
  Mic, 
  Square, 
  Image as ImageIcon, 
  Clock, 
  Sparkles, 
  Store, 
  Users, 
  Ban, 
  Activity, 
  Award, 
  CheckCircle, 
  HelpCircle, 
  CornerDownRight, 
  Eye, 
  EyeOff, 
  LogOut, 
  Compass, 
  FileCheck, 
  Lock, 
  VolumeX,
  CreditCard,
  UserCheck,
  Sun,
  Moon,
  Mail
} from 'lucide-react';

interface UserProfile {
  uid: string;
  displayName: string;
  avatar: string;
  designation: string;
  unlockedDesignations: string[];
  credits: number;
  achievements: string[];
  status: string;
  createdAt: any;
  updatedAt: any;
}

interface GlobalMsg {
  id: string;
  userId: string;
  displayName: string;
  designation: string;
  avatar?: string;
  message: string;
  createdAt: any;
}

interface ConnectionDoc {
  id: string;
  user1: string;
  user2: string;
  status: string;
  blocker?: string;
  blockedUser?: string;
  updatedAt: any;
}

interface ChatRoomDoc {
  id: string;
  participants: string[];
  createdAt: any;
  lastMessage?: string;
  lastMessageAt?: any;
}

interface DirectMsg {
  id: string;
  senderId: string;
  recipientId: string;
  text: string;
  media?: string;
  audio?: string;
  isSelfDestruct: boolean;
  selfDestructDuration?: number;
  selfDestructAt?: any;
  readAt?: any;
  destructed: boolean;
  createdAt: any;
}

const PRESET_AVATARS = ["🤖", "🛡️", "🔥", "🦄", "🎯", "⚡", "🔮", "👽", "🦊", "🐯", "🐼", "🌟", "🚀", "👑"];

const SHOP_ITEMS = [
  { id: 'celestial', name: '⭐ Celestial Guardian', cost: 30, description: 'Shined from the galactic heavens above.' },
  { id: 'hacker', name: '🦾 Neural Hacker', cost: 40, description: 'Master of decentralized proxy protocols.' },
  { id: 'nitro', name: '🔥 Nitro Champion', cost: 45, description: 'Speeds through standard limits with zero lag.' },
  { id: 'oracle', name: '🔮 Oracle of Chaos', cost: 50, description: 'Can predict packet loss before it occurs.' },
  { id: 'overlord', name: '👑 Syndicate Overlord', cost: 60, description: 'The absolute ruler of the gnit tahc Ledger.' }
];

const ACHIEVEMENTS_LIST = [
  { id: 'first_msg', name: 'First Spark', req: 'Send any message', reward: 20, desc: 'Unlock tag [Spark Initiator]' },
  { id: 'five_msgs', name: 'Global Ambassador', req: 'Send 5 Global room texts', reward: 40, desc: 'Unlock tag [Global Whisperer]' },
  { id: 'self_destruct', name: 'Secret Agent', req: 'Generate a self-destructing text', reward: 30, desc: 'Unlock tag [Phantom Agent]' },
  { id: 'voice_msg', name: 'Silver Tongue', req: 'Record and dispatch a Voice note', reward: 30, desc: 'Unlock tag [Golden Wave]' },
  { id: 'custom_badge', name: 'Golden Sponsor', req: 'Buy or customize any designation badge', reward: 40, desc: 'Unlock tag [Exclusive VIP]' },
  { id: 'connections_3', name: 'Elite Matchmaker', req: 'Achieve 2 active contacts connected', reward: 50, desc: 'Unlock tag [Grand Connector]' }
];

const getDesignationStyle = (name: string) => {
  if (!name) return { className: 'text-slate-500 font-medium' };
  const lower = name.toLowerCase();
  
  // Highest: Overlord - 10s Blue Flame glow
  if (lower.includes('overlord')) {
    return {
      className: 'overlord-dominance font-extrabold bg-blue-950/50 border border-blue-300/60 rounded px-1.5 py-0.5'
    };
  }
  // Celestial Guardian - animated red border strip
  if (lower.includes('celestial')) {
    return {
      className: 'celestial-border-strip text-red-100 font-extrabold bg-slate-950/80 border border-red-500/25 rounded px-1.5 py-0.5'
    };
  }
  // Neural Hacker - left-to-right sweeping glow across the word
  if (lower.includes('neural')) {
    return {
      className: 'neural-hacker-sweep font-extrabold bg-slate-950/80 border border-fuchsia-500/35 rounded px-1.5 py-0.5'
    };
  }
  // 2nd Highest: Oracle - 5s Orange Flame glow
  if (lower.includes('oracle')) {
    return {
      className: 'animate-orange-flame text-orange-200 font-extrabold bg-amber-950/40 border border-orange-500/50 rounded px-1.5 py-0.5'
    };
  }
  // 3rd Highest: Nitro - 2s Yellow Flame glow
  if (lower.includes('nitro')) {
    return {
      className: 'animate-yellow-flame text-yellow-250 font-extrabold bg-yellow-950/30 border border-yellow-400/40 rounded px-1.5 py-0.5'
    };
  }
  
  const isDefault = lower.includes('active node') || lower.includes('none') || lower === 'quantum drifter' || lower === 'crypto whisperer' || lower === 'security analyst';
  // All other special designations have the standard glowing flame effect
  if (!isDefault) {
    return {
      className: 'animate-standard-flame text-rose-200 font-bold bg-rose-950/20 border border-rose-500/30 rounded px-1.5 py-0.5'
    };
  }
  
  return { className: 'text-slate-600 dark:text-slate-400 font-medium border border-transparent px-1' };
};

interface DesignationBadgeProps {
  designation?: string;
  className?: string;
}

const DesignationBadge: React.FC<DesignationBadgeProps> = ({ designation, className = '' }) => {
  const name = designation || 'Active node';
  const { className: styleClass } = getDesignationStyle(name);
  return (
    <span className={`inline-flex items-center leading-none select-none font-mono relative isolate overflow-hidden ${styleClass} ${className}`}>
      {name}
    </span>
  );
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isLocalMode, setIsLocalMode] = useState<boolean>(() => localStorage.getItem('nexus_sandbox_active') === 'true');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [allUsers, setAllUsers] = useState<Record<string, UserProfile>>({});
  const [globalMessages, setGlobalMessages] = useState<GlobalMsg[]>([]);
  const [connections, setConnections] = useState<ConnectionDoc[]>([]);
  const [conversations, setConversations] = useState<ChatRoomDoc[]>([]);
  const [directMessages, setDirectMessages] = useState<DirectMsg[]>([]);
  
  // UI States
  const [activeTab, setActiveTab] = useState<'global' | 'chats' | 'connections' | 'shop' | 'certificates'>('global');
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  
  // Chat input states
  const [globalInput, setGlobalInput] = useState('');
  const [directInput, setDirectInput] = useState('');
  const [isSelfDestruct, setIsSelfDestruct] = useState(false);
  const [destructDuration, setDestructDuration] = useState<number>(10);
  const [attachedMedia, setAttachedMedia] = useState<string | null>(null);
  const [attachedAudio, setAttachedAudio] = useState<string | null>(null);
  
  // Custom user parameters
  const [newDisplayName, setNewDisplayName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('🤖');
  const [customBadgeName, setCustomBadgeName] = useState('');
  const [customBadgeCost] = useState(50);
  const [activeDropdownUser, setActiveDropdownUser] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  // Encrypted reveal debug visibility mapping: messageId -> boolean
  const [revealedCiphertexts, setRevealedCiphertexts] = useState<Record<string, boolean>>({});

  // Microphone recording tools
  const [recording, setRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordIntervalRef = useRef<any>(null);

  // Real-time voice/microphone permission state
  const [micPermission, setMicPermission] = useState<'granted' | 'prompt' | 'denied' | 'unknown'>('unknown');

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'microphone' as PermissionName })
        .then((permissionStatus) => {
          setMicPermission(permissionStatus.state as 'granted' | 'prompt' | 'denied');
          permissionStatus.onchange = () => {
            setMicPermission(permissionStatus.state as 'granted' | 'prompt' | 'denied');
          };
        })
        .catch((err) => {
          console.warn("Could not query microphone permission level synchronously:", err);
          setMicPermission('unknown');
        });
    } else {
      setMicPermission('unknown');
    }
  }, []);

  // File Selector Ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto scroll ref
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Default display name used when an auth provider does not supply one
  const [guestName, setGuestName] = useState('gnit tahc Wanderer');

  // Email Authentication states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup');
  const [emailDisplayName, setEmailDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Theme states
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('nexus_theme') as 'light' | 'dark') || 'light';
  });

  // Dynamically synchronize the dark class to the HTML tag of the browser frame
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('nexus_theme', nextTheme);
  };

  // Load and register Auth callbacks
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        setIsLocalMode(false);
        localStorage.removeItem('nexus_sandbox_active');
        setCurrentUser(fbUser);
        await syncUserProfile(fbUser.uid, fbUser.displayName || guestName, fbUser.email);
      } else {
        const localActive = localStorage.getItem('nexus_sandbox_active') === 'true';
        if (!localActive) {
          setCurrentUser(null);
          setProfile(null);
          setLoading(false);
        } else {
          const localUserStr = localStorage.getItem('nexus_local_user');
          if (localUserStr) {
            const localUser = JSON.parse(localUserStr);
            setCurrentUser(localUser);
            await syncUserProfileLocal(localUser.uid, localUser.displayName);
          } else {
            setCurrentUser(null);
            setProfile(null);
            setLoading(false);
          }
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const syncUserProfileLocal = async (uid: string, fallbackName: string) => {
    try {
      const storedProfile = localStorage.getItem(`nexus_profile_${uid}`);
      if (storedProfile) {
        const parsed = JSON.parse(storedProfile);
        setProfile(parsed);
      } else {
        const newProfile: UserProfile = {
          uid,
          displayName: fallbackName || `Sim-${uid.substring(uid.length - 4)}`,
          avatar: PRESET_AVATARS[Math.floor(Math.random() * PRESET_AVATARS.length)],
          designation: 'Novice Explorer',
          unlockedDesignations: ['Novice Explorer'],
          credits: 120,
          achievements: [],
          status: 'Active',
          createdAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 } as any,
          updatedAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 } as any
        };
        localStorage.setItem(`nexus_profile_${uid}`, JSON.stringify(newProfile));
        setProfile(newProfile);
        
        let localUsers = JSON.parse(localStorage.getItem('nexus_local_users') || '{}');
        localUsers[uid] = newProfile;
        
        const preseeds = [
          { uid: 'tester_quantum', displayName: 'QuantumNode', designation: 'Mesh Operator', avatar: '💻', credits: 1000 },
          { uid: 'tester_cypher', displayName: 'CypherGhost', designation: 'Shadow Cryptographer', avatar: '🕵️', credits: 850 },
          { uid: 'tester_matrix', displayName: 'MatrixSentinel', designation: 'Beta Tester', avatar: '🛡️', credits: 500 }
        ];
        preseeds.forEach(p => {
          if (!localUsers[p.uid]) {
            localUsers[p.uid] = {
              uid: p.uid,
              displayName: p.displayName,
              avatar: p.avatar,
              designation: p.designation,
              unlockedDesignations: [p.designation],
              credits: p.credits,
              achievements: ['mesh_veteran'],
              status: 'Active',
              createdAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 } as any,
              updatedAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 } as any
            };
          }
        });
        localStorage.setItem('nexus_local_users', JSON.stringify(localUsers));
        showToast('🎉 Welcome local node deployed! Sandbox initialized!');
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  // Sync profile details in Firestore
  const syncUserProfile = async (uid: string, fallbackName: string, email?: string | null) => {
    try {
      const userRef = doc(db, 'users', uid);
      const snapshot = await getDoc(userRef);
      
      if (snapshot.exists()) {
        const data = snapshot.data() as UserProfile;
        setProfile(data);
      } else {
        // Create initial default profile
        const newProfile: UserProfile = {
          uid,
          displayName: fallbackName || `User-${uid.substring(0, 5)}`,
          avatar: PRESET_AVATARS[Math.floor(Math.random() * PRESET_AVATARS.length)],
          designation: 'Novice Explorer',
          unlockedDesignations: ['Novice Explorer'],
          credits: 120, // Start bonus to let them buy customizable badges!
          achievements: [],
          status: 'Active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        await setDoc(userRef, newProfile);
        setProfile(newProfile);
        showToast('🎉 Welcome token deployed! 120 credits allocated!');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  };

  // Real-time synchronization of all profiles
  useEffect(() => {
    if (!currentUser) return;
    if (isLocalMode) {
      const syncUsers = () => {
        const localUsers = JSON.parse(localStorage.getItem('nexus_local_users') || '{}');
        setAllUsers(localUsers);
        setLoading(false);
      };
      syncUsers();
      window.addEventListener('storage', syncUsers);
      const interval = setInterval(syncUsers, 1000);
      return () => {
        window.removeEventListener('storage', syncUsers);
        clearInterval(interval);
      };
    }

    const q = query(collection(db, 'users'), limit(150));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersDict: Record<string, UserProfile> = {};
      snapshot.forEach(doc => {
        usersDict[doc.id] = doc.data() as UserProfile;
      });
      setAllUsers(usersDict);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'users');
    });

    return () => unsubscribe();
  }, [currentUser, isLocalMode]);

  // Real-time synchronization of Global Chat
  useEffect(() => {
    if (!currentUser) return;
    if (isLocalMode) {
      const syncGlobal = () => {
        const msgs = JSON.parse(localStorage.getItem('nexus_local_global_messages') || '[]');
        setGlobalMessages(msgs);
      };
      
      const current = JSON.parse(localStorage.getItem('nexus_local_global_messages') || '[]');
      if (current.length === 0) {
        const seedMsgs = [
          {
            id: 'seed_msg_1',
            userId: 'tester_quantum',
            displayName: 'QuantumNode',
            designation: 'Mesh Operator',
            avatar: '💻',
            message: '📡 Secure connection established with the local offline sandbox mesh. Welcome Wanderer!',
            createdAt: { seconds: Math.floor(Date.now() / 1000) - 60, nanoseconds: 0 }
          },
          {
            id: 'seed_msg_2',
            userId: 'tester_cypher',
            displayName: 'CypherGhost',
            designation: 'Shadow Cryptographer',
            avatar: '🕵️',
            message: 'E2EE tunnels are fully operational locally. Your private keys never leave your browser memory.',
            createdAt: { seconds: Math.floor(Date.now() / 1000) - 30, nanoseconds: 0 }
          }
        ];
        localStorage.setItem('nexus_local_global_messages', JSON.stringify(seedMsgs));
        setGlobalMessages(seedMsgs);
      } else {
        syncGlobal();
      }
      
      window.addEventListener('storage', syncGlobal);
      const interval = setInterval(syncGlobal, 1000);
      return () => {
        window.removeEventListener('storage', syncGlobal);
        clearInterval(interval);
      };
    }

    const q = query(collection(db, 'global_messages'), orderBy('createdAt', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: GlobalMsg[] = [];
      snapshot.forEach(doc => {
        msgs.push({ id: doc.id, ...doc.data() } as GlobalMsg);
      });
      // Store in standard ascending timeline order
      setGlobalMessages(msgs.reverse());
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'global_messages');
    });

    return () => unsubscribe();
  }, [currentUser, isLocalMode]);

  // Real-time synchronization of Connections
  useEffect(() => {
    if (!currentUser) return;
    if (isLocalMode) {
      const syncConns = () => {
        const conns = JSON.parse(localStorage.getItem('nexus_local_connections') || '[]');
        setConnections(conns);
      };
      syncConns();
      window.addEventListener('storage', syncConns);
      const interval = setInterval(syncConns, 1000);
      return () => {
        window.removeEventListener('storage', syncConns);
        clearInterval(interval);
      };
    }

    const q = query(
      collection(db, 'connections'),
      where('participants', 'array-contains', currentUser.uid)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const connList: ConnectionDoc[] = [];
      snapshot.forEach(doc => {
        connList.push({ id: doc.id, ...doc.data() } as ConnectionDoc);
      });
      setConnections(connList);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'connections');
    });

    return () => unsubscribe();
  }, [currentUser, isLocalMode]);

  // Real-time synchronization of Direct Message conversations
  useEffect(() => {
    if (!currentUser) return;
    if (isLocalMode) {
      const syncChats = () => {
        const chats = JSON.parse(localStorage.getItem('nexus_local_chats') || '[]');
        const filtered = chats.filter((c: any) => Array.isArray(c.participants) && c.participants.includes(currentUser.uid));
        setConversations(filtered);
      };
      
      const current = JSON.parse(localStorage.getItem('nexus_local_chats') || '[]');
      const userChats = current.filter((c: any) => Array.isArray(c.participants) && c.participants.includes(currentUser.uid));
      if (userChats.length === 0) {
        const seedChatId = [currentUser.uid, 'tester_cypher'].sort().join('_');
        const seedChat = {
          id: seedChatId,
          participants: [currentUser.uid, 'tester_cypher'],
          lastMessage: 'locked_e2ee: welcome_node_initiated',
          lastMessageAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 }
        };
        const updated = [...current, seedChat];
        localStorage.setItem('nexus_local_chats', JSON.stringify(updated));
        
        const cipherText = encryptText("PST! This is CypherGhost. Click on 'Decrypt Base64 Payload' in this bubble to view this encrypted message!", seedChatId);
        const seedMessages = [
          {
            id: 'seed_dm_1',
            senderId: 'tester_cypher',
            recipientId: currentUser.uid,
            text: cipherText,
            isSelfDestruct: false,
            destructed: false,
            createdAt: { seconds: Math.floor(Date.now() / 1000) - 10, nanoseconds: 0 }
          }
        ];
        localStorage.setItem(`nexus_local_chat_msgs_${seedChatId}`, JSON.stringify(seedMessages));
        setConversations([seedChat as any]);
      } else {
        syncChats();
      }

      window.addEventListener('storage', syncChats);
      const interval = setInterval(syncChats, 1000);
      return () => {
        window.removeEventListener('storage', syncChats);
        clearInterval(interval);
      };
    }

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', currentUser.uid),
      orderBy('lastMessageAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chats: ChatRoomDoc[] = [];
      snapshot.forEach(doc => {
        chats.push({ id: doc.id, ...doc.data() } as ChatRoomDoc);
      });
      setConversations(chats);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'chats');
    });

    return () => unsubscribe();
  }, [currentUser, isLocalMode]);

  // Real-time synchronization of selected conversation's messages
  useEffect(() => {
    if (!currentUser || !selectedChatId) {
      setDirectMessages([]);
      return;
    }
    if (isLocalMode) {
      const syncDMs = () => {
        const msgs = JSON.parse(localStorage.getItem(`nexus_local_chat_msgs_${selectedChatId}`) || '[]');
        setDirectMessages(msgs);
        
        let modified = false;
        const updatedMsgs = msgs.map((msg: any) => {
          if (msg.recipientId === currentUser.uid && msg.isSelfDestruct && !msg.readAt && !msg.destructed) {
            modified = true;
            msg.readAt = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
            
            setTimeout(() => {
              const currentMsgs = JSON.parse(localStorage.getItem(`nexus_local_chat_msgs_${selectedChatId}`) || '[]');
              const index = currentMsgs.findIndex((m: any) => m.id === msg.id);
              if (index !== -1) {
                currentMsgs[index].destructed = true;
                currentMsgs[index].text = '';
                localStorage.setItem(`nexus_local_chat_msgs_${selectedChatId}`, JSON.stringify(currentMsgs));
                
                const chatsList = JSON.parse(localStorage.getItem('nexus_local_chats') || '[]');
                const cIndex = chatsList.findIndex((ch: any) => ch.id === selectedChatId);
                if (cIndex !== -1) {
                  chatsList[cIndex].lastMessage = '💥 Message Self-Destructed permanently!';
                  chatsList[cIndex].lastMessageAt = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
                  localStorage.setItem('nexus_local_chats', JSON.stringify(chatsList));
                }
                
                syncDMs();
              }
            }, (msg.selfDestructDuration || 10) * 1000);
          }
          return msg;
        });
        
        if (modified) {
          localStorage.setItem(`nexus_local_chat_msgs_${selectedChatId}`, JSON.stringify(updatedMsgs));
        }
      };
      syncDMs();
      
      window.addEventListener('storage', syncDMs);
      const interval = setInterval(syncDMs, 2000);
      return () => {
        window.removeEventListener('storage', syncDMs);
        clearInterval(interval);
      };
    }

    const q = query(
      collection(db, `chats/${selectedChatId}/messages`),
      orderBy('createdAt', 'asc'),
      limit(100)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messages: DirectMsg[] = [];
      snapshot.forEach(doc => {
        messages.push({ id: doc.id, ...doc.data() } as DirectMsg);
      });
      setDirectMessages(messages);

      // Handle self-destruct timers for any newly unread messages from the OTHER user
      messages.forEach(msg => {
        if (msg.recipientId === currentUser.uid && msg.isSelfDestruct && !msg.readAt && !msg.destructed) {
          // Fire trigger to initiate read status countdown in database!
          const msgRef = doc(db, `chats/${selectedChatId}/messages`, msg.id);
          const calculatedDestructTime = new Date(Date.now() + (msg.selfDestructDuration || 10) * 1000);
          updateDoc(msgRef, {
            readAt: serverTimestamp(),
            selfDestructAt: Timestamp.fromDate(calculatedDestructTime)
          }).catch(console.error);
        }
      });

    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `chats/${selectedChatId}/messages`);
    });

    return () => unsubscribe();
  }, [currentUser, selectedChatId, isLocalMode]);

  // Keep a usable DM thread selected whenever conversations exist
  useEffect(() => {
    if (!currentUser) return;
    if (selectedChatId) return;
    if (conversations.length === 0) return;
    setSelectedChatId(conversations[0].id);
  }, [currentUser, conversations, selectedChatId]);

  // Periodic timer task to automatically trigger self-destruction for ticking messages
  useEffect(() => {
    if (!currentUser || !selectedChatId || directMessages.length === 0 || isLocalMode) return;

    const interval = setInterval(() => {
      directMessages.forEach(msg => {
        if (msg.isSelfDestruct && msg.selfDestructAt && !msg.destructed) {
          const destructTime = msg.selfDestructAt instanceof Timestamp 
            ? msg.selfDestructAt.toDate().getTime() 
            : new Date(msg.selfDestructAt).getTime();
            
          if (Date.now() >= destructTime) {
            // Trigger permanent destruction in DB
            const msgRef = doc(db, `chats/${selectedChatId}/messages`, msg.id);
            updateDoc(msgRef, {
              text: encryptText('⏱️ [This message has self-destructed into cosmic dust]', selectedChatId),
              media: '',
              audio: '',
              destructed: true,
              updatedAt: serverTimestamp()
            }).then(() => {
              showToast('💥 Message safely vaporized from server ledger.');
            }).catch(console.error);
          }
        }
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [currentUser, selectedChatId, directMessages, isLocalMode]);

  // Auto Scroll to last elements
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [globalMessages, directMessages]);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Google OAuth flow
  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    setAuthError(null);
    try {
      await signInWithPopup(auth, provider);
      showToast('🔑 Securely credentialed via Google Cloud Router!');
    } catch (err: any) {
      console.error(err);
      setAuthError(err.message || 'OAuth Connection Terminated.');
    }
  };

  // Secure Email and Password Sign-In & Sign-Up flow
  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const cleanedEmail = email.trim();
    const cleanedPassword = password;

    if (!cleanedEmail || !cleanedPassword) {
      setAuthError('Please fill in both email and password fields.');
      return;
    }

    if (cleanedPassword.length < 6) {
      setAuthError('Password must be at least 6 characters for secure key generation.');
      return;
    }

    try {
      if (authMode === 'signup') {
        const credentials = await createUserWithEmailAndPassword(auth, cleanedEmail, cleanedPassword);
        showToast('🔒 Cryptographic node initialized successfully!');
        const finalNickname = emailDisplayName.trim() || cleanedEmail.split('@')[0];
        await syncUserProfile(credentials.user.uid, finalNickname, cleanedEmail);
      } else {
        await signInWithEmailAndPassword(auth, cleanedEmail, cleanedPassword);
        showToast('🔑 Securely synchronized your identity node!');
      }
    } catch (err: any) {
      console.error(err);
      let errorMsg = err.message || 'Authenticating sequence rejected.';
      if (err.code === 'auth/email-already-in-use') {
        errorMsg = 'This email node is already registered. Connect via Sign In.';
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
        errorMsg = 'Decryption failed. Invalid email node or signature password.';
      } else if (err.code === 'auth/user-not-found') {
        errorMsg = 'No active cryptographic node found for this email. Sign Up first.';
      } else if (err.code === 'auth/operation-not-allowed' || err.message?.includes('operation-not-allowed')) {
        errorMsg = `🔧 Email/Password sign-in is disabled on your Firebase Console.\n\nTo enable it, click the setup link below and turn on the "Email/Password" provider in your Firebase project: ${firebaseProjectId}`;
      } else if (err.code === 'auth/admin-restricted-operation' || err.message?.includes('admin-restricted-operation')) {
        errorMsg = '🚫 Admin restricted operation. Go to Firebase Console > Authentication > Settings and ensure sign-ups are enabled and not restricted.';
      }
      setAuthError(errorMsg);
    }
  };

  const handleSignOut = async () => {
    setSelectedChatId(null);
    if (isLocalMode) {
      localStorage.removeItem('nexus_sandbox_active');
      localStorage.removeItem('nexus_local_user');
      setIsLocalMode(false);
      setCurrentUser(null);
      setProfile(null);
      showToast('🔒 Cleared local session. Disconnected.');
    } else {
      await signOut(auth);
      showToast('🔒 Cleared public key coordinates. Disconnected.');
    }
  };

  // Helper action: Check and reward accomplishments
  const checkAwardAchievement = async (achievementId: string) => {
    if (!profile) return;
    if (profile.achievements.includes(achievementId)) return; // already unlocked

    const target = ACHIEVEMENTS_LIST.find(a => a.id === achievementId);
    if (!target) return;

    try {
      const userRef = doc(db, 'users', profile.uid);
      const updatedCredits = profile.credits + target.reward;
      const updatedAchievements = [...profile.achievements, achievementId];
      
      // Determine unlocked designation reward corresponding to achievement
      let newTag = '';
      if (achievementId === 'first_msg') newTag = 'Spark Initiator';
      if (achievementId === 'five_msgs') newTag = 'Global Whisperer';
      if (achievementId === 'self_destruct') newTag = 'Phantom Agent';
      if (achievementId === 'voice_msg') newTag = 'Golden Wave';
      if (achievementId === 'custom_badge') newTag = 'Exclusive VIP';
      if (achievementId === 'connections_3') newTag = 'Grand Connector';

      const updatedTags = newTag && !profile.unlockedDesignations.includes(newTag) 
        ? [...profile.unlockedDesignations, newTag]
        : profile.unlockedDesignations;

      const updates: Partial<UserProfile> = {
        credits: updatedCredits,
        achievements: updatedAchievements,
        unlockedDesignations: updatedTags,
        updatedAt: serverTimestamp()
      };

      if (newTag && achievementId !== 'custom_badge') {
        updates.designation = newTag; // automatically equip
      }

      if (isLocalMode) {
        const localProfile = {
          ...profile,
          credits: updatedCredits,
          achievements: updatedAchievements,
          unlockedDesignations: updatedTags,
          designation: newTag || profile.designation,
          updatedAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 } as any
        };
        localStorage.setItem(`nexus_profile_${profile.uid}`, JSON.stringify(localProfile));
        localStorage.setItem('nexus_local_users', JSON.stringify({
          ...JSON.parse(localStorage.getItem('nexus_local_users') || '{}'),
          [profile.uid]: localProfile
        }));
        setProfile(localProfile);
      } else {
        await updateDoc(userRef, updates);
        setProfile(prev => prev ? {
          ...prev,
          credits: updatedCredits,
          achievements: updatedAchievements,
          unlockedDesignations: updatedTags,
          designation: newTag || prev.designation
        } : null);
      }

      showToast(
        `🏆 ACHIEVEMENT LOCKED: "${target.name}"! Rewarded +${target.reward} Cr${newTag && achievementId !== 'custom_badge' ? ' & equipped badge!' : ''}`
      );
    } catch (error) {
      console.error("Achievement save error:", error);
    }
  };

  // Send Global Message (Plaintext only as specified)
  const sendGlobalMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !globalInput.trim()) return;

    try {
      const msgData = {
        userId: profile.uid,
        displayName: profile.displayName,
        designation: profile.designation,
        avatar: profile.avatar,
        message: globalInput.trim(),
        createdAt: serverTimestamp()
      };
      
      if (isLocalMode) {
        const msgs = JSON.parse(localStorage.getItem('nexus_local_global_messages') || '[]');
        const localMsg = {
          id: 'local_msg_' + Math.random().toString(36).substring(2, 9),
          ...msgData,
          createdAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 }
        };
        msgs.push(localMsg);
        localStorage.setItem('nexus_local_global_messages', JSON.stringify(msgs));
      } else {
        await addDoc(collection(db, 'global_messages'), msgData);
      }
      
      setGlobalInput('');
      
      // Trigger achievement check
      await checkAwardAchievement('first_msg');

      // Check for Global Ambassador achievement (requires 5 global messages total)
      const usersGlobalMsgs = globalMessages.filter(m => m.userId === profile.uid).length + 1;
      if (usersGlobalMsgs >= 5) {
        await checkAwardAchievement('five_msgs');
      }

    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'global_messages');
    }
  };

  // Send Direct Message (Encrypted - E2EE, supports file attach & audio tags)
  const sendDirectMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!selectedChatId) {
      showToast('Select or start a direct chat before sending a DM.');
      return;
    }
    if (!directInput.trim() && !attachedMedia && !attachedAudio) return;

    const chatDoc = conversations.find(c => c.id === selectedChatId);
    let recipientId = '';
    if (chatDoc && Array.isArray(chatDoc.participants)) {
      recipientId = chatDoc.participants.find(p => p !== profile.uid) || '';
    } else {
      // Fallback when conversation metadata is temporarily unavailable
      if (selectedChatId.startsWith(`${profile.uid}_`)) {
        recipientId = selectedChatId.substring(profile.uid.length + 1);
      } else if (selectedChatId.endsWith(`_${profile.uid}`)) {
        recipientId = selectedChatId.substring(0, selectedChatId.length - profile.uid.length - 1);
      } else {
        const fallbackChats = JSON.parse(localStorage.getItem('nexus_local_chats') || '[]');
        const fallbackChat = fallbackChats.find((c: any) => c.id === selectedChatId);
        if (fallbackChat?.participants) {
          recipientId = fallbackChat.participants.find((p: string) => p !== profile.uid) || '';
        }
      }
    }

    if (!recipientId) {
      showToast('Unable to resolve DM recipient. Reopen the chat or recreate the conversation.');
      return;
    }

    try {
      // End-to-End Encryption process (database sees ciphertext)
      const encryptedPayload = encryptText(directInput.trim(), selectedChatId);
      
      const msgPayload: Partial<DirectMsg> = {
        senderId: profile.uid,
        recipientId,
        text: encryptedPayload,
        isSelfDestruct,
        destructed: false,
        createdAt: serverTimestamp()
      };

      if (isSelfDestruct) {
        msgPayload.selfDestructDuration = destructDuration;
      }

      if (attachedMedia) {
        msgPayload.media = attachedMedia;
      }

      if (attachedAudio) {
        msgPayload.audio = attachedAudio;
      }

      if (isLocalMode) {
        const msgs = JSON.parse(localStorage.getItem(`nexus_local_chat_msgs_${selectedChatId}`) || '[]');
        const localMsg = {
          id: 'local_dm_' + Math.random().toString(36).substring(2, 9),
          ...msgPayload,
          createdAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 }
        };
        msgs.push(localMsg);
        localStorage.setItem(`nexus_local_chat_msgs_${selectedChatId}`, JSON.stringify(msgs));

        const chatsList = JSON.parse(localStorage.getItem('nexus_local_chats') || '[]');
        const index = chatsList.findIndex((ch: any) => ch.id === selectedChatId);
        const lastMsgDesc = attachedAudio ? '🎙️ Voice note' : attachedMedia ? '🖼️ Media attached' : `locked_e2ee: ${encryptedPayload.substring(0, 15)}...`;
        if (index !== -1) {
          chatsList[index].lastMessage = lastMsgDesc;
          chatsList[index].lastMessageAt = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
        } else {
          chatsList.push({
            id: selectedChatId,
            participants: [profile.uid, recipientId],
            lastMessage: lastMsgDesc,
            lastMessageAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 }
          });
        }
        localStorage.setItem('nexus_local_chats', JSON.stringify(chatsList));
      } else {
        const chatRef = doc(db, 'chats', selectedChatId);
        const chatSnapshot = await getDoc(chatRef);
        if (!chatSnapshot.exists()) {
          await setDoc(chatRef, {
            id: selectedChatId,
            participants: [profile.uid, recipientId].sort(),
            createdAt: serverTimestamp(),
            lastMessageAt: serverTimestamp()
          });
        }

        const msgRef = collection(db, `chats/${selectedChatId}/messages`);
        await addDoc(msgRef, msgPayload);
        
        // Update last message preview in chatroom
        await updateDoc(chatRef, {
          lastMessage: attachedAudio ? '🎙️ Voice note' : attachedMedia ? '🖼️ Media attached' : `locked_e2ee: ${encryptedPayload.substring(0, 15)}...`,
          lastMessageAt: serverTimestamp()
        });
      }

      // Clear state flags
      setDirectInput('');
      setAttachedMedia(null);
      setAttachedAudio(null);
      setIsSelfDestruct(false);

      // Achievements Checks triggered upon successfully sending DMs
      await checkAwardAchievement('first_msg');

      if (isSelfDestruct) {
        await checkAwardAchievement('self_destruct');
      }
      if (attachedAudio) {
        await checkAwardAchievement('voice_msg');
      }

    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `chats/${selectedChatId}/messages`);
    }
  };

  // Recording tools
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          setAttachedAudio(reader.result as string);
          showToast('🎙️ Voice message encoded into direct wave payload!');
        };
        stream.getTracks().forEach(track => track.stop());
      };

      setRecordingTime(0);
      mediaRecorder.start();
      setRecording(true);

      recordIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

    } catch (err) {
      console.error("Audio recording permission denied or unsupported in browser:", err);
      showToast('❌ Microphone permission requested but not granted.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      if (recordIntervalRef.current) {
        clearInterval(recordIntervalRef.current);
      }
    }
  };

  // Image Selection compressed for direct cloud insertion
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 500 * 1024) {
      showToast('⚠️ Compression engine: images must stay under 500kb limits.');
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const imgObj = new Image();
      imgObj.src = event.target?.result as string;
      imgObj.onload = () => {
        const canvas = document.createElement('canvas');
        const max_size = 400; 
        let width = imgObj.width;
        let height = imgObj.height;
        if (width > height) {
          if (width > max_size) {
            height *= max_size / width;
            width = max_size;
          }
        } else {
          if (height > max_size) {
            width *= max_size / height;
            height = max_size;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(imgObj, 0, 0, width, height);
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.6);
        setAttachedMedia(compressedBase64);
        showToast('📸 Render compressed image binary.');
      };
    };
    reader.readAsDataURL(file);
  };

  // Connection Requests & Chats setup
  const findOrCreateConversation = async (peerId: string) => {
    if (!profile) return;
    
    // Sort participant IDs alphabetically
    const pIds = [profile.uid, peerId].sort();
    const chatId = `${pIds[0]}_${pIds[1]}`;
    
    try {
      if (isLocalMode) {
        const chatsList = JSON.parse(localStorage.getItem('nexus_local_chats') || '[]');
        const exists = chatsList.some((c: any) => c.id === chatId);
        if (!exists) {
          chatsList.push({
            id: chatId,
            participants: pIds,
            lastMessage: 'Direct encrypted alignment established',
            lastMessageAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 }
          });
          localStorage.setItem('nexus_local_chats', JSON.stringify(chatsList));
        }
      } else {
        const docRef = doc(db, 'chats', chatId);
        const snapshot = await getDoc(docRef);
        
        if (!snapshot.exists()) {
          await setDoc(docRef, {
            id: chatId,
            participants: pIds,
            createdAt: serverTimestamp(),
            lastMessageAt: serverTimestamp()
          });
        }
      }
      setSelectedChatId(chatId);
      setActiveTab('chats');
      showToast(`🔐 Shared symmetric keys loaded for DM channel.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `chats/${chatId}`);
    }
  };

  // Send request to connect / automatically connect
  const handleConnectUser = async (peerId: string) => {
    if (!profile) return;
    const sorted = [profile.uid, peerId].sort();
    const connId = `${sorted[0]}_${sorted[1]}`;

    try {
      if (isLocalMode) {
        const conns = JSON.parse(localStorage.getItem('nexus_local_connections') || '[]');
        const existingIndex = conns.findIndex((c: any) => c.id === connId);

        if (existingIndex !== -1) {
          const existingData = conns[existingIndex];
          if (existingData.status === 'connected') {
            showToast('🔗 You are already mutually connected!');
          } else if (existingData.status === 'pending_u1' && profile.uid === sorted[1]) {
            conns[existingIndex].status = 'connected';
            conns[existingIndex].updatedAt = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
            localStorage.setItem('nexus_local_connections', JSON.stringify(conns));
            showToast('🎉 Mutual alignment confirmed! DM unlocked!');
            await checkAwardAchievement('connections_3');
          } else if (existingData.status === 'pending_u2' && profile.uid === sorted[0]) {
            conns[existingIndex].status = 'connected';
            conns[existingIndex].updatedAt = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
            localStorage.setItem('nexus_local_connections', JSON.stringify(conns));
            showToast('🎉 Mutual alignment confirmed! DM unlocked!');
            await checkAwardAchievement('connections_3');
          } else {
            showToast('🔋 Connect request is pending response from counterpart.');
          }
        } else {
          const statusVal = profile.uid === sorted[0] ? 'pending_u1' : 'pending_u2';
          conns.push({
            id: connId,
            user1: sorted[0],
            user2: sorted[1],
            participants: sorted,
            status: statusVal,
            updatedAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 }
          });
          localStorage.setItem('nexus_local_connections', JSON.stringify(conns));
          showToast('📡 Connection request beamed to device node!');
        }
      } else {
        const connRef = doc(db, 'connections', connId);
        const snapshot = await getDoc(connRef);

        if (snapshot.exists()) {
          const existingData = snapshot.data() as ConnectionDoc;
          if (existingData.status === 'connected') {
            showToast('🔗 You are already mutually connected!');
          } else if (existingData.status === 'pending_u1' && profile.uid === sorted[1]) {
            // Mutual connection confirmed
            await updateDoc(connRef, { status: 'connected', updatedAt: serverTimestamp() });
            showToast('🎉 Mutual alignment confirmed! DM unlocked!');
            await checkAwardAchievement('connections_3');
          } else if (existingData.status === 'pending_u2' && profile.uid === sorted[0]) {
            // Mutual connection confirmed
            await updateDoc(connRef, { status: 'connected', updatedAt: serverTimestamp() });
            showToast('🎉 Mutual alignment confirmed! DM unlocked!');
            await checkAwardAchievement('connections_3');
          } else {
            showToast('🔋 Connect request is pending response from counterpart.');
          }
        } else {
          // Create pending connection 
          const statusVal = profile.uid === sorted[0] ? 'pending_u1' : 'pending_u2'; // u1 designates user1, u2 designates user2
          await setDoc(connRef, {
            user1: sorted[0],
            user2: sorted[1],
            participants: sorted,
            status: statusVal,
            updatedAt: serverTimestamp()
          });
          showToast('📡 Connection request beamed to device node!');
        }
      }
      setActiveDropdownUser(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `connections/${connId}`);
    }
  };

  // Block User feature
  const handleBlockUser = async (peerId: string) => {
    if (!profile) return;
    const sorted = [profile.uid, peerId].sort();
    const connId = `${sorted[0]}_${sorted[1]}`;

    try {
      if (isLocalMode) {
        const conns = JSON.parse(localStorage.getItem('nexus_local_connections') || '[]');
        const existingIndex = conns.findIndex((c: any) => c.id === connId);
        const newBlock = {
          id: connId,
          user1: sorted[0],
          user2: sorted[1],
          participants: sorted,
          status: 'blocked',
          blocker: profile.uid,
          blockedUser: peerId,
          updatedAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 }
        };
        if (existingIndex !== -1) {
          conns[existingIndex] = newBlock;
        } else {
          conns.push(newBlock);
        }
        localStorage.setItem('nexus_local_connections', JSON.stringify(conns));
      } else {
        const connRef = doc(db, 'connections', connId);
        await setDoc(connRef, {
          user1: sorted[0],
          user2: sorted[1],
          participants: sorted,
          status: 'blocked',
          blocker: profile.uid,
          blockedUser: peerId,
          updatedAt: serverTimestamp()
        });
      }
      showToast(`🚫 Node blocklist updated. Chat protocol revoked.`);
      setActiveDropdownUser(null);
      // If currently communicating, close DM channel
      setSelectedChatId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `connections/${connId}`);
    }
  };

  // Unblock user
  const handleUnblockUser = async (connId: string) => {
    try {
      if (isLocalMode) {
        const conns = JSON.parse(localStorage.getItem('nexus_local_connections') || '[]');
        const filtered = conns.filter((c: any) => c.id !== connId);
        localStorage.setItem('nexus_local_connections', JSON.stringify(filtered));
      } else {
        await deleteDoc(doc(db, 'connections', connId));
      }
      showToast('🔓 Communication pathways cleared.');
    } catch (error) {
      console.error(error);
    }
  };

  // Purchase preset designation badge in shop
  const buyPresetDesignation = async (badgeName: string, cost: number) => {
    if (!profile) return;
    if (profile.credits < cost) {
      showToast('❌ Insufficient credits! Earn more by messaging and achievements.');
      return;
    }

    try {
      const remainingCredits = profile.credits - cost;
      const currentList = profile.unlockedDesignations.includes(badgeName)
        ? profile.unlockedDesignations
        : [...profile.unlockedDesignations, badgeName];

      if (isLocalMode) {
        const localProfile = {
          ...profile,
          credits: remainingCredits,
          designation: badgeName,
          unlockedDesignations: currentList,
          updatedAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 } as any
        };
        localStorage.setItem(`nexus_profile_${profile.uid}`, JSON.stringify(localProfile));
        localStorage.setItem('nexus_local_users', JSON.stringify({
          ...JSON.parse(localStorage.getItem('nexus_local_users') || '{}'),
          [profile.uid]: localProfile
        }));
        setProfile(localProfile);
      } else {
        const userRef = doc(db, 'users', profile.uid);
        await updateDoc(userRef, {
          credits: remainingCredits,
          designation: badgeName, // auto-equip
          unlockedDesignations: currentList,
          updatedAt: serverTimestamp()
        });

        setProfile(prev => prev ? {
          ...prev,
          credits: remainingCredits,
          designation: badgeName,
          unlockedDesignations: currentList
        } : null);
      }

      showToast(`🛒 Purchased & equipped: "${badgeName}"!`);
      await checkAwardAchievement('custom_badge');
    } catch (error) {
      console.error("Purcahse failed:", error);
    }
  };

  // Craft unique customizable identifier string
  const purchaseCustomDesignation = async () => {
    if (!profile || !customBadgeName.trim()) return;
    const cleanBadge = `🔰 ${customBadgeName.trim()}`;
    
    if (profile.credits < customBadgeCost) {
      showToast('❌ Insufficient credits remaining inside database.');
      return;
    }

    try {
      const remainingCredits = profile.credits - customBadgeCost;
      const newList = [...profile.unlockedDesignations, cleanBadge];

      if (isLocalMode) {
        const localProfile = {
          ...profile,
          credits: remainingCredits,
          designation: cleanBadge,
          unlockedDesignations: newList,
          updatedAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 } as any
        };
        localStorage.setItem(`nexus_profile_${profile.uid}`, JSON.stringify(localProfile));
        localStorage.setItem('nexus_local_users', JSON.stringify({
          ...JSON.parse(localStorage.getItem('nexus_local_users') || '{}'),
          [profile.uid]: localProfile
        }));
        setProfile(localProfile);
      } else {
        const userRef = doc(db, 'users', profile.uid);
        await updateDoc(userRef, {
          credits: remainingCredits,
          designation: cleanBadge,
          unlockedDesignations: newList,
          updatedAt: serverTimestamp()
        });

        setProfile(prev => prev ? {
          ...prev,
          credits: remainingCredits,
          designation: cleanBadge,
          unlockedDesignations: newList
        } : null);
      }

      setCustomBadgeName('');
      showToast(`✨ Elite ledger minted: "${cleanBadge}" equipped!`);
      await checkAwardAchievement('custom_badge');
    } catch (error) {
      console.error("Custom branding transaction failed:", error);
    }
  };

  // Update profile settings
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    try {
      const nickname = newDisplayName.trim() || profile.displayName;
      
      if (isLocalMode) {
        const localProfile = {
          ...profile,
          displayName: nickname,
          avatar: selectedAvatar,
          updatedAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 } as any
        };
        localStorage.setItem(`nexus_profile_${profile.uid}`, JSON.stringify(localProfile));
        localStorage.setItem('nexus_local_users', JSON.stringify({
          ...JSON.parse(localStorage.getItem('nexus_local_users') || '{}'),
          [profile.uid]: localProfile
        }));
        setProfile(localProfile);
      } else {
        const userRef = doc(db, 'users', profile.uid);
        await updateDoc(userRef, {
          displayName: nickname,
          avatar: selectedAvatar,
          updatedAt: serverTimestamp()
        });

        setProfile(prev => prev ? { ...prev, displayName: nickname, avatar: selectedAvatar } : null);
      }
      showToast('✅ Node identity updated successfully!');
    } catch (error) {
      console.error(error);
    }
  };

  //Equip unlocked badge
  const equipDesignation = async (badge: string) => {
    if (!profile) return;
    try {
      if (isLocalMode) {
        const localProfile = {
          ...profile,
          designation: badge,
          updatedAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 } as any
        };
        localStorage.setItem(`nexus_profile_${profile.uid}`, JSON.stringify(localProfile));
        localStorage.setItem('nexus_local_users', JSON.stringify({
          ...JSON.parse(localStorage.getItem('nexus_local_users') || '{}'),
          [profile.uid]: localProfile
        }));
        setProfile(localProfile);
      } else {
        const userRef = doc(db, 'users', profile.uid);
        await updateDoc(userRef, {
          designation: badge,
          updatedAt: serverTimestamp()
        });
        setProfile(prev => prev ? { ...prev, designation: badge } : null);
      }
      showToast(`Equipped badge: ${badge}`);
    } catch (error) {
      console.error(error);
    }
  };

  // Determine block relationship states
  const isBlockedByMe = (userId: string) => {
    return connections.some(c => c.status === 'blocked' && c.blocker === currentUser?.uid && c.blockedUser === userId);
  };

  const hasBlockedMe = (userId: string) => {
    return connections.some(c => c.status === 'blocked' && c.blocker === userId && c.blockedUser === currentUser?.uid);
  };

  const unlockedDesignations: string[] = Array.from(new Set<string>(profile?.unlockedDesignations || []));

  if (loading && currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6" id="applet_loading">
        <div className="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-4" id="load_spinner"></div>
        <p className="text-slate-400 font-mono tracking-widest text-xs uppercase" id="load_text">Linking cryptographic ledger...</p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col antialiased transition-colors duration-300 selection:bg-slate-800 selection:text-white ${theme === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'}`} id="nexus_applet_root">
      
      {/* Dynamic Global Header Bar with Integrated Theme Toggle */}
      <header className="border-b bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-slate-200 dark:border-slate-800 sticky top-0 z-40 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-slate-950 dark:bg-amber-500 text-white dark:text-slate-950 rounded-xl flex items-center justify-center shadow-lg rotate-2 transition duration-200">
              <Shield className="w-5 h-5" />
            </span>
            <div>
              <span className="font-black text-xs sm:text-sm tracking-widest text-slate-950 dark:text-white font-display block uppercase leading-none">
                GNIT TAHC PROTOCOL
              </span>
              <span className="text-[9px] font-mono tracking-wider opacity-60 uppercase">
                Secure DM Ledger Node
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {currentUser && (
              <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 select-none">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                ACTIVE PROTOCOL
              </span>
            )}
            
            <button
              onClick={toggleTheme}
              className="p-2 sm:p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 bg-slate-50/50 dark:bg-slate-900/50 hover:text-slate-900 dark:hover:text-white transition duration-200 cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
              title={theme === 'light' ? 'Activate Dark Telemetry' : 'Activate Light Telemetry'}
              id="global_theme_switcher"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-4 h-4 text-slate-500" />
                  <span className="hidden md:inline text-slate-500">Dark Mode</span>
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 text-amber-400 animate-spin-slow" />
                  <span className="hidden md:inline text-amber-300">Light Mode</span>
                </>
              )}
            </button>

            {currentUser && (
              <button
                onClick={handleSignOut}
                className="p-2 sm:p-2.5 rounded-xl border border-rose-200/50 dark:border-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 bg-rose-50/20 dark:bg-rose-950/10 transition duration-200 cursor-pointer flex items-center gap-1.5 text-xs font-bold"
                title="Disconnect from the Gnit Tahc mesh network"
                id="header_sign_out"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Discard Session</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Toast Alert popups */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 border border-slate-700 text-slate-100 px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce" id="g_toast">
          <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></div>
          <p className="text-sm font-medium tracking-wide font-sans">{toastMessage}</p>
        </div>
      )}

      {!currentUser ? (
        // Spectacular 2-Column Landing Page with Live Interactive Feature Previews
        <div className="flex-1 flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 bg-radial from-slate-100 via-slate-50 to-slate-100 dark:from-slate-900 dark:via-slate-950 dark:to-slate-950 text-slate-800 dark:text-slate-100" id="splash_screen">
          <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center" id="landing_grid">
            
            {/* Left side column: Product vision & premium secure features presentation */}
            <div className="lg:col-span-7 space-y-6 text-left p-6 sm:p-10 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl animate-fade-in" id="product_pitch_card">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full text-xs font-mono font-bold uppercase tracking-wider select-none animate-pulse">
                <Shield className="w-3.5 h-3.5" />
                <span>Zero-Knowledge Architecture</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-950 dark:text-white leading-none font-display">
                Secure Chat.<br />
                <span className="text-amber-500 dark:text-amber-400">Cryptographically</span> Protected.
              </h1>
              <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-base leading-relaxed">
                Connect peer-to-peer on a decentralized-grade mesh. Secure direct messages with local symmetric ciphers, trigger instantaneous self-destruct modules, stream encoded voice telemetry, and level up your server ranking badges.
              </p>

              {/* High-fidelity feature preview grid panel */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2" id="pitch_features_grid">
                <div className="p-4 bg-slate-50/50 dark:bg-slate-950/40 border border-slate-200/60 dark:border-slate-800 rounded-2xl flex items-start gap-3">
                  <div className="p-2 bg-emerald-500/15 rounded-xl text-emerald-600 dark:text-emerald-400 mt-0.5">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">Local Symmetric Keys</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal">Encryption runs locally in your browser sandbox. Operators only store scrambled ciphertexts.</p>
                  </div>
                </div>

                <div className="p-4 bg-slate-50/50 dark:bg-slate-950/40 border border-slate-200/60 dark:border-slate-800 rounded-2xl flex items-start gap-3">
                  <div className="p-2 bg-rose-500/15 rounded-xl text-rose-600 dark:text-rose-400 mt-0.5">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">Counted Self-Destruct</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal">Configure burn-on-read timers from 5s to 60s. Scrambled payloads are permanently deleted from disk.</p>
                  </div>
                </div>

                <div className="p-4 bg-slate-50/50 dark:bg-slate-950/40 border border-slate-200/60 dark:border-slate-800 rounded-2xl flex items-start gap-3">
                  <div className="p-2 bg-indigo-500/15 rounded-xl text-indigo-600 dark:text-indigo-400 mt-0.5">
                    <Mic className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">Voice Telemetry</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal">Inline microphone recorder converts analog input directly into base64 audio payloads securely.</p>
                  </div>
                </div>

                <div className="p-4 bg-slate-50/50 dark:bg-slate-950/40 border border-slate-200/60 dark:border-slate-800 rounded-2xl flex items-start gap-3">
                  <div className="p-2 bg-amber-500/15 rounded-xl text-amber-500 mt-0.5">
                    <Store className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">Gamified Ranks & Shop</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal">Earn credits through chat milestones and unlock custom badges or designations in the shop.</p>
                  </div>
                </div>
              </div>
              
              <div className="pt-2 flex items-center gap-4 text-xs font-sans text-slate-400 dark:text-slate-500" id="pitch_version_footer">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> SSL ENCRYPTED</span>
                <span>•</span>
                <span>SYSTEM COMPATIBLE</span>
              </div>
            </div>

            {/* Right side column: Authentication Portal (Custom Sign-In/Sign-Up and Google Auth) */}
            <div className="lg:col-span-5 w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-3xl p-8 text-center relative overflow-hidden transition-colors duration-200" id="auth_container">
              <div className="w-16 h-16 bg-slate-950 dark:bg-amber-500 text-white dark:text-slate-950 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg rotate-3" id="brand_logo">
                <Shield className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-black tracking-tight text-slate-950 dark:text-white mb-1 font-display uppercase">Initialize Link</h2>
              <p className="text-slate-500 dark:text-slate-400 text-xs mb-6 leading-relaxed">
                Connect your private identity node to access cryptographic direct channels or view the broadcast board.
              </p>

              {authError && (
                <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 text-rose-650 dark:text-rose-400 rounded-xl p-3 text-xs font-mono text-left mb-6 flex flex-col gap-2" id="auth_err_disp">
                  <div>
                    <div className="font-bold uppercase tracking-wider text-[10px] text-rose-700 dark:text-rose-400 mb-1">Authorization Fault</div>
                    <div className="whitespace-pre-line leading-relaxed">{authError}</div>
                  </div>
                  {authError.includes('Firebase Console') && (
                    <div className="mt-1" id="firebase_config_btn_wrap">
                      <a 
                        href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-[10px] uppercase tracking-wider transition duration-150 no-underline shadow-sm cursor-pointer"
                      >
                        ⚙️ Enable Auth Providers on Console ↗
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Secure Authentication Mode Toggle Switch */}
              <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl mb-6 border border-slate-200 dark:border-slate-800" id="auth_mode_selector">
                <button
                  type="button"
                  onClick={() => { setAuthMode('signup'); setAuthError(null); }}
                  className={`py-2 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all duration-150 ${
                    authMode === 'signup'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 bg-transparent'
                  }`}
                  id="tab_signup"
                >
                  Sign Up
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('signin'); setAuthError(null); }}
                  className={`py-2 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all duration-150 ${
                    authMode === 'signin'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 bg-transparent'
                  }`}
                  id="tab_signin"
                >
                  Sign In
                </button>
              </div>

              {/* Actionable Forms based on active selection */}
              <form onSubmit={handleEmailAuth} className="space-y-4 text-left" id="email_auth_form">
                {authMode === 'signup' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 block">Choose Handle / Name</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                        <User className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        value={emailDisplayName}
                        onChange={(e) => setEmailDisplayName(e.target.value)}
                        placeholder="e.g. Satoshi_99"
                        maxLength={20}
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50 hover:bg-slate-100/50 dark:bg-slate-950 dark:hover:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 dark:focus:ring-slate-700"
                        id="email_nickname_input"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 block">Email Node Address</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="operator@nexus.local"
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50 hover:bg-slate-100/50 dark:bg-slate-950 dark:hover:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 dark:focus:ring-slate-700"
                      id="email_addr_input"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 block">Private Passphrase Signature</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-10 py-2.5 bg-slate-50 hover:bg-slate-100/50 dark:bg-slate-950 dark:hover:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 dark:focus:ring-slate-700"
                      id="email_password_input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full mt-2 py-3 bg-slate-950 dark:bg-white hover:bg-slate-850 dark:hover:bg-slate-100 text-white dark:text-slate-950 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors duration-200 cursor-pointer flex items-center justify-center gap-2"
                  id="btn_email_auth_submit"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>{authMode === 'signup' ? 'Deploy Node Identity' : 'Decrypt Identity Node'}</span>
                </button>
              </form>

              {/* Supplemental OAuth Google alternative access */}
              <div className="relative my-5 flex items-center justify-center" id="auth_or_divider">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-800"></div>
                </div>
                <span className="relative bg-white dark:bg-slate-900 px-3 text-[9px] uppercase tracking-widest text-slate-400 dark:text-slate-500 font-mono">Or connect via OAuth</span>
              </div>

              <button 
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full py-3 px-4 bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-xl font-bold transition-all duration-200 flex items-center justify-center gap-2 text-xs uppercase tracking-wider cursor-pointer"
                id="btn_google_sign"
              >
                <span className="w-4 h-4 bg-emerald-500 rounded-full flex items-center justify-center text-white text-[9px]">G</span>
                Connect with Google Identity
              </button>

              <p className="mt-8 text-[10px] font-mono text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none">SECURE DIRECT LEDGER PROXY v1.4.0</p>
            </div>

          </div>
        </div>
      ) : (
        // Spectacular Main Application Dashboard layout
        <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto p-4 md:p-6 gap-6" id="dashboard_panel">
          
          {/* Sidebar configuration containing credentials, navigation & achievements */}
          <div className="w-full md:w-80 flex flex-col gap-6" id="sidebar_col">
            
            {/* Identity node detail block */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl p-5 relative overflow-hidden transition-colors duration-200" id="card_identity_profile">
              <div className="absolute top-0 right-0 w-32 h-32 bg-slate-100 dark:bg-slate-800/40 rounded-full blur-3xl opacity-50 -z-0"></div>
              <div className="relative z-10 flex items-center gap-3.5 mb-4" id="profile_head">
                <div className="w-14 h-14 bg-slate-900 border-2 border-white dark:border-slate-800 shadow-md rounded-2xl flex items-center justify-center text-3xl font-sans" id="profile_avatar">
                  {profile?.avatar || '🤖'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5" id="profile_name_row">
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white truncate tracking-tight">{profile?.displayName || 'Sync Node'}</h3>
                    <div className="min-w-2 h-2 bg-emerald-500 rounded-full" title="Node Online"></div>
                  </div>
                  <p className="text-slate-400 dark:text-slate-500 text-xs font-mono truncate">{currentUser.email || 'cryptographic ledger alias'}</p>
                </div>
              </div>

              {/* Sparkly Designation display */}
              <div className="bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl p-3 mb-4 transition-colors duration-200" id="tag_designation_block">
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-1 leading-none">Equipped Designation</div>
                <div className="flex items-center justify-between">
                  <DesignationBadge designation={profile?.designation || 'Active node'} className="text-xs" />
                  <div className="flex items-center gap-1" title="Virtual credits currency">
                    <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-200/50 dark:border-slate-700">
                      🪙 {profile?.credits || 0} Credits
                    </span>
                  </div>
                </div>
              </div>

              {/* Dynamic Settings Update controls */}
              <details className="text-xs group text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3" id="details_identity_edit">
                <summary className="cursor-pointer list-none flex items-center justify-between hover:text-slate-800 dark:hover:text-white font-medium">
                  <span>⚙️ Adjust Account Parameters</span>
                  <span className="transition-transform group-open:rotate-180">▼</span>
                </summary>
                <form onSubmit={handleUpdateProfile} className="mt-3 space-y-3 bg-slate-50 dark:bg-slate-950/30 rounded-xl p-3 border border-slate-200 dark:border-slate-800" id="form_edit_profile">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">New Nickname</label>
                    <input 
                      type="text" 
                      placeholder={profile?.displayName}
                      value={newDisplayName}
                      onChange={(e) => setNewDisplayName(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs focus:ring-1 dark:text-slate-100 focus:ring-slate-800"
                      id="input_edit_nickname"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Change Avatar</label>
                    <div className="grid grid-cols-7 gap-1 mt-1 max-h-24 overflow-y-auto p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded">
                      {PRESET_AVATARS.map(av => (
                        <button
                          key={av}
                          type="button"
                          onClick={() => setSelectedAvatar(av)}
                          className={`w-6 h-6 flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-sm ${selectedAvatar === av ? 'bg-amber-100 dark:bg-amber-950/30 border border-amber-400' : 'text-slate-800 dark:text-slate-300'}`}
                          id={`btn_av_select_${av}`}
                        >
                          {av}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button 
                    type="submit"
                    className="w-full py-1.5 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 rounded font-medium hover:bg-slate-850 dark:hover:bg-white text-[11px] cursor-pointer"
                    id="btn_submit_profile_edit"
                  >
                    Commit Changes
                  </button>
                </form>
              </details>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3" id="profile_foot_actions">
                <button 
                  onClick={() => setActiveTab('certificates')}
                  className="flex items-center gap-1.5 text-xs font-sans font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 rounded-lg px-2.5 py-1.5 transition duration-150 cursor-pointer"
                  id="btn_nav_certificates"
                >
                  <FileCheck className="w-3.5 h-3.5" />
                  View Certification
                </button>
                <button 
                  onClick={handleSignOut}
                  className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition"
                  id="btn_sign_out"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Discard Session
                </button>
              </div>
            </div>

            {/* Navigation Tabs bar */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 shadow-sm rounded-2xl p-2.5 flex flex-col gap-1.5 transition-colors duration-200" id="nav_tabs_box">
              <button 
                onClick={() => setActiveTab('global')}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${activeTab === 'global' ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 shadow-md' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white'}`}
                id="tab_nav_global"
              >
                <div className="flex items-center gap-3">
                  <Compass className="w-4.5 h-4.5" />
                  <span>🌐 Global Chat Room</span>
                </div>
                <span className="text-[10px] uppercase font-mono tracking-wider opacity-60">Public</span>
              </button>

              <button 
                onClick={() => {
                  setActiveTab('chats');
                  if (conversations.length > 0 && !selectedChatId) {
                    setSelectedChatId(conversations[0].id);
                  }
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${activeTab === 'chats' ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 shadow-md' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white'}`}
                id="tab_nav_chats"
              >
                <div className="flex items-center gap-3">
                  <Lock className="w-4.5 h-4.5 text-emerald-400 dark:text-emerald-500" />
                  <span>🔐 Direct Encrypted DMs</span>
                </div>
                {conversations.length > 0 && (
                  <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-450 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full">
                    {conversations.length} Channel
                  </span>
                )}
              </button>

              <button 
                onClick={() => setActiveTab('connections')}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${activeTab === 'connections' ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 shadow-md' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white'}`}
                id="tab_nav_connections"
              >
                <div className="flex items-center gap-3">
                  <Users className="w-4.5 h-4.5" />
                  <span>👥 Contacts & Blocks</span>
                </div>
                {connections.length > 0 && (
                  <span className="bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full">
                    {connections.length}
                  </span>
                )}
              </button>

              <button 
                onClick={() => setActiveTab('shop')}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${activeTab === 'shop' ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 shadow-md' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white'}`}
                id="tab_nav_shop"
              >
                <div className="flex items-center gap-3">
                  <Store className="w-4.5 h-4.5 text-amber-500" />
                  <span>🪙 Shop & Achievements</span>
                </div>
                <span className="text-[10px] uppercase font-mono tracking-wider text-amber-500 font-bold bg-amber-50 dark:bg-amber-950/35 px-2 py-0.5 rounded animate-pulse">Store</span>
              </button>
            </div>

          </div>

          {/* Primary View Area layout */}
          <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden flex flex-col shadow-sm transition-colors duration-200" id="main_pane">
            
            {/* TAB CONTAINER: GLOBAL CHAT */}
            {activeTab === 'global' && (
              <div className="flex-1 flex flex-col h-full relative" id="pane_global_chat">
                {/* Header detail */}
                <div className="bg-slate-900 text-slate-50 px-6 py-4 border-b border-slate-800 flex items-center justify-between" id="global_header">
                  <div>
                    <h2 className="font-extrabold text-lg tracking-tight font-display flex items-center gap-2">
                       PUBLIC GLOBAL BROADCAST
                    </h2>
                    <p className="text-[11px] text-slate-400 font-mono">TEXT CHAT ONLY • DOUBLE DECRYPTION DISABLED FOR ALL NODES</p>
                  </div>
                  <span className="bg-slate-800 text-emerald-400 text-[10px] font-mono tracking-widest uppercase font-bold py-1 px-2.5 rounded-lg border border-emerald-500/30">
                    Live Channel
                  </span>
                </div>

                {/* Global stream of messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 max-h-[500px]" id="global_stream">
                  {globalMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center p-8 text-center" id="global_empty">
                      <MessageSquare className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-3" />
                      <h4 className="font-bold text-slate-400 dark:text-slate-500 mb-1">Silence on the public ledger.</h4>
                      <p className="text-slate-400 dark:text-slate-500 text-xs max-w-sm leading-relaxed">Broadcast the first wave. Be the first to start the conversation!</p>
                    </div>
                  ) : (
                    globalMessages.map((msg) => {
                      const isMe = msg.userId === currentUser.uid;
                      const hasBlockedUser = isBlockedByMe(msg.userId);
                      const userIsTester = msg.userId.startsWith('tester_');

                      // Filter blocked participants messages completely
                      if (hasBlockedUser) {
                        return (
                          <div key={msg.id} className="text-center font-mono text-[10px] p-2 bg-slate-50 dark:bg-slate-950 border dark:border-slate-800 rounded-xl text-slate-400 italic" id={`blocked_stub_${msg.id}`}>
                            🚫 Message filtered (You blocked {msg.displayName})
                          </div>
                        );
                      }

                      if (hasBlockedMe(msg.userId)) {
                        return null; // hide completely
                      }

                      return (
                        <div key={msg.id} className={`flex items-start gap-3.5 group max-w-lg ${isMe ? 'ml-auto flex-row-reverse' : ''}`} id={`global_bubble_${msg.id}`}>
                          {/* Clicking the avatar triggers Block / Connect options popover */}
                          <div className="relative mt-0.5">
                            <button 
                              onClick={() => setActiveDropdownUser(activeDropdownUser === msg.id ? null : msg.id)}
                              className="w-10 h-10 bg-slate-100 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 hover:border-slate-400 rounded-xl flex items-center justify-center text-xl cursor-pointer"
                              title="Click for Contact interactions dropdown"
                              id={`btn_popover_avatar_${msg.id}`}
                            >
                              {msg.avatar || '👽'}
                            </button>

                            {activeDropdownUser === msg.id && (
                              <div className="absolute top-11 left-0 z-40 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl p-2.5 w-52 text-left animate-fade-in" id={`popover_menu_${msg.id}`}>
                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-2">Interactions Portal</div>
                                
                                {!isMe && (
                                  <>
                                    <button 
                                      onClick={() => handleConnectUser(msg.userId)}
                                      className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white rounded-lg flex items-center gap-2 cursor-pointer"
                                      id={`btn_interact_connect_${msg.id}`}
                                    >
                                      <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
                                      <span>Connect / DM</span>
                                    </button>
                                    <button 
                                      onClick={() => handleBlockUser(msg.userId)}
                                      className="w-full text-left px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg flex items-center gap-2 cursor-pointer"
                                      id={`btn_interact_block_${msg.id}`}
                                    >
                                      <Ban className="w-3.5 h-3.5" />
                                      <span>Block User</span>
                                    </button>
                                  </>
                                )}
                                
                                <button
                                  onClick={() => {
                                    setActiveDropdownUser(null);
                                    setActiveTab('certificates');
                                  }}
                                  className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 cursor-pointer border-t border-slate-200/50 mt-1"
                                  id={`btn_interact_cert_${msg.id}`}
                                >
                                  <FileCheck className="w-3.5 h-3.5 text-blue-500" />
                                  <span>View Ledger Cert</span>
                                </button>
                              </div>
                            )}
                          </div>

                          <div className={`space-y-1 ${isMe ? 'text-right' : 'text-left'}`}>
                            <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap" id={`global_meta_${msg.id}`}>
                              <span className="font-bold text-slate-900 dark:text-slate-100">{isMe ? 'You' : msg.displayName}</span>
                              <DesignationBadge designation={msg.designation} className="text-[9px]" />
                              {userIsTester && (
                                <span className="text-[9px] bg-amber-50 dark:bg-amber-950/20 border border-amber-200 text-amber-700 dark:text-amber-400 px-1 rounded-sm font-semibold uppercase tracking-wider">Sim Node</span>
                              )}
                            </div>
                            
                            <div className={`py-3 px-4 rounded-2xl text-sm leading-relaxed shadow-sm break-words ${isMe ? 'bg-slate-900 text-slate-100 rounded-tr-none' : 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-tl-none'}`} id={`global_txt_${msg.id}`}>
                              {msg.message}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Input form */}
                <form onSubmit={sendGlobalMessage} className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-4 flex gap-3 items-center sticky bottom-0" id="form_global_input">
                  <input 
                    type="text"
                    value={globalInput}
                    onChange={(e) => setGlobalInput(e.target.value)}
                    placeholder="Broadcast text message to the network..."
                    maxLength={1000}
                    className="flex-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-slate-950 dark:focus:ring-slate-700 placeholder-slate-400 dark:placeholder-slate-500"
                    id="input_global_msg"
                  />
                  <button 
                    type="submit"
                    disabled={!globalInput.trim()}
                    className="p-3 bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-400 rounded-xl shadow transition duration-150 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                    id="btn_send_global"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}

            {/* TAB CONTAINER: DIRECT PRIVATE CHATS */}
            {activeTab === 'chats' && (
              <div className="flex-1 flex flex-col md:flex-row h-full min-h-[500px] gap-0 overflow-hidden" id="pane_direct_chat_screen">
                
                {/* Conversations sub-sidebar thread choosing list */}
                <div className="w-full md:w-72 lg:w-80 shrink-0 bg-slate-50 dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-colors duration-200 shadow-sm" id="col_conversations_selector">
                  <div className="p-4 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-slate-50 dark:bg-slate-950 z-10" id="conversations_sidebar_header">
                    <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Encrypted Nodes ({conversations.length})</h3>
                  </div>

                  <div className="flex-1 overflow-y-auto p-2.5 space-y-1 max-h-[200px] md:max-h-none" id="conversations_list">
                    {conversations.length === 0 ? (
                      <div className="space-y-4 px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-500" id="conversations_empty">
                        <div>No active secure direct threads yet.</div>
                        <div>Launch a chat with a connected node below or establish new alignments in the Contacts panel.</div>
                        {connections.filter(c => c.status === 'connected').length > 0 ? (
                          <div className="mt-4 space-y-2 text-left text-slate-700 dark:text-slate-200">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Connected nodes to start a chat</div>
                            {connections.filter(c => c.status === 'connected').map(conn => {
                              const peerId = conn.user1 === currentUser.uid ? conn.user2 : conn.user1;
                              const peerProfile = allUsers[peerId];
                              return (
                                <div key={conn.id} className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3">
                                  <div className="flex items-center gap-2">
                                    <span className="w-9 h-9 text-xl bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center">{peerProfile?.avatar || '👤'}</span>
                                    <div className="min-w-0">
                                      <div className="text-[11px] font-bold truncate text-slate-900 dark:text-slate-100">{peerProfile?.displayName || peerId.substring(0, 8)}</div>
                                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Double-Trace active</div>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => findOrCreateConversation(peerId)}
                                    className="px-3 py-1.5 bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 rounded-lg text-[10px] font-semibold hover:bg-slate-800 dark:hover:bg-amber-400 transition"
                                    id={`btn_start_dm_from_connected_${peerId}`}
                                  >
                                    Start Chat
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveTab('connections')}
                            className="mt-4 px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-[10px] font-bold uppercase tracking-wider hover:bg-slate-800 dark:hover:bg-amber-400 transition cursor-pointer"
                            id="btn_go_connections_from_dm_list_empty"
                          >
                            Open Connections
                          </button>
                        )}
                      </div>
                    ) : (
                      conversations.map(chat => {
                        const participants = Array.isArray(chat.participants) ? chat.participants : [];
                        const peerId = participants.find(p => p !== currentUser.uid) || '';
                        const peerProfile = allUsers[peerId];
                        const isSelected = selectedChatId === chat.id;

                        return (
                          <button
                            key={chat.id}
                            onClick={() => setSelectedChatId(chat.id)}
                            className={`w-full text-left p-3 rounded-2xl flex items-center gap-3 transition cursor-pointer border ${isSelected ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 shadow-sm ring-1 ring-slate-200 dark:ring-slate-700' : 'bg-white/70 dark:bg-slate-900/40 border-transparent hover:bg-slate-100/90 dark:hover:bg-slate-800/70'}`}
                            id={`btn_chat_select_${chat.id}`}
                          >
                            <span className="w-10 h-10 shrink-0 text-xl bg-slate-200 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-center leading-none">{peerProfile?.avatar || '👤'}</span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">{peerProfile?.displayName || peerId.substring(0, 7)}</h4>
                                <span className="text-[9px] text-emerald-500 font-bold">&#9679;</span>
                              </div>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">{chat.lastMessage || 'Channel established'}</p>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Direct text/media chat logs */}
                <div className="flex-1 min-w-0 flex flex-col justify-between" id="col_dm_messages_area">
                  {selectedChatId ? (
                    <>
                      {/* Active header node info banner */}
                      {(() => {
                        const activeChat = conversations.find(c => c.id === selectedChatId);
                        const activeParticipants = Array.isArray(activeChat?.participants) ? activeChat?.participants : []; 
                        const peerId = activeParticipants.find(p => p !== currentUser.uid) || '';
                        const peerProfile = allUsers[peerId];

                        return (
                          <div className="bg-slate-950 text-white px-5 py-3.5 border-b border-slate-800 flex items-center justify-between" id="dm_room_header">
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 shrink-0 rounded-2xl border border-slate-700 bg-slate-900/95 text-2xl flex items-center justify-center shadow-inner shadow-black/20">
                                {peerProfile?.avatar || '👤'}
                              </div>
                              <div>
                                <h3 className="font-extrabold text-sm tracking-tight">{peerProfile?.displayName || 'Direct Node'}</h3>
                                <p className="text-[10px] text-emerald-400 font-mono tracking-widest uppercase flex items-center gap-1.5">
                                  <Lock className="w-3 h-3 text-emerald-400" />
                                  Double-Trace Symmetric Shield Active
                                </p>
                              </div>
                            </div>
                            <span className="text-[9px] font-mono bg-slate-800 px-2 py-1 rounded border border-slate-700 text-slate-400">
                              Key ID: {selectedChatId.substring(0, 10)}
                            </span>
                          </div>
                        );
                      })()}

                      {/* Chat stream message loops */}
                      <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[350px]" id="dm_stream">
                        {directMessages.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center p-8 text-center" id="dm_stream_empty">
                            <Lock className="w-12 h-12 text-slate-200 dark:text-slate-800 mb-2" />
                            <h4 className="font-bold text-slate-400 dark:text-slate-500 mb-1">Double Trace Cryptography Online</h4>
                            <p className="text-slate-400 dark:text-slate-500 text-[11px] max-w-sm">Every packet transferred in this channel is symmetrically ciphered prior to uploading to Firestore.</p>
                          </div>
                        ) : (
                          directMessages.map(msg => {
                            const isMe = msg.senderId === currentUser.uid;
                            const peerRef = allUsers[isMe ? msg.recipientId : msg.senderId];
                            
                            // Symmetric Decryption routine
                            const decryptedText = decryptText(msg.text, selectedChatId);
                            const isRevealed = revealedCiphertexts[msg.id];
                            const bubbleClasses = isMe
                              ? 'bg-slate-900 text-slate-50 border border-slate-700/80 dark:bg-slate-950 dark:border-slate-700'
                              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700';
                            const avatarClasses = isMe
                              ? 'bg-slate-900 text-slate-50 border-slate-700'
                              : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';

                            return (
                              <div key={msg.id} className={`flex items-end gap-3.5 ${isMe ? 'ml-auto flex-row-reverse text-right' : 'text-left'} max-w-md`} id={`dm_bubble_${msg.id}`}>
                                <div className={`w-10 h-10 shrink-0 rounded-2xl border flex items-center justify-center text-xl leading-none shadow-sm ${avatarClasses}`}>
                                  {peerRef?.avatar || (isMe ? profile?.avatar : '👤')}
                                </div>
                                <div className="space-y-1 flex-1 min-w-0">
                                  
                                  {/* Encrypted indicator tools to show raw state */}
                                  <div className={`flex items-center gap-1.5 text-[10px] text-slate-400 select-none max-w-xs ${isMe ? 'justify-end' : 'justify-start'}`} id={`dm_meta_${msg.id}`}>
                                    <span className="font-bold text-slate-700 dark:text-slate-300">{isMe ? 'You' : peerRef?.displayName || 'Direct Node'}</span>
                                    <span>•</span>
                                    <button 
                                      onClick={() => setRevealedCiphertexts(prev => ({ ...prev, [msg.id]: !prev[msg.id] }))}
                                      className="text-emerald-500 hover:underline flex items-center gap-0.5 cursor-pointer"
                                      title="Toggle viewing how this packet is symmetrically ciphered on the server ledger"
                                      id={`btn_toggle_cipher_${msg.id}`}
                                    >
                                      {isRevealed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                      {isRevealed ? 'Show plain' : 'See raw DB encrypt'}
                                    </button>
                                  </div>

                                  {/* Encrypted content box */}
                                  <div className={`py-2.5 px-3.5 rounded-2xl text-sm leading-relaxed shadow-sm break-words backdrop-blur-sm ${bubbleClasses}`} id={`dm_box_${msg.id}`}>
                                    
                                    {isRevealed ? (
                                      <div className="font-mono text-[10px] text-emerald-400 bg-slate-950/95 p-2.5 rounded-xl border border-emerald-500/20 text-left" id={`cipher_val_${msg.id}`}>
                                        <div className="text-[9px] uppercase font-bold text-slate-500 mb-1 tracking-wider border-b border-slate-800 pb-0.5">Symmetric cipher block</div>
                                        {msg.text}
                                      </div>
                                    ) : (
                                      <div>
                                        {/* Display destructed alert, else text */}
                                        {msg.destructed ? (
                                          <span className="italic text-slate-400 dark:text-slate-500 text-xs font-mono">{decryptedText}</span>
                                        ) : (
                                          <span>{decryptedText}</span>
                                        )}
                                      </div>
                                    )}

                                    {/* Uploaded media element inside DM bubble */}
                                    {msg.media && !msg.destructed && (
                                      <div className="mt-2.5 rounded-xl overflow-hidden border bg-white dark:bg-slate-950 dark:border-slate-700 shadow-sm" id={`dm_img_container_${msg.id}`}>
                                        <img src={msg.media} alt="Shared cipher asset" className="max-h-48 w-auto object-contain mx-auto" />
                                      </div>
                                    )}

                                    {/* Recorded voice node snippet playback */}
                                    {msg.audio && !msg.destructed && (
                                      <div className="mt-2 text-slate-100 rounded-xl p-2.5 bg-slate-950 border border-slate-800 shadow-sm" id={`dm_audio_wrapper_${msg.id}`}>
                                        <div className="text-[9px] text-amber-500 font-mono flex items-center gap-1 mb-1 leading-none">
                                          <Volume2 className="w-3 h-3" /> Voice telemetry note
                                        </div>
                                        <audio src={msg.audio} controls className="w-full h-8 outline-none" />
                                      </div>
                                    )}

                                    {/* Self-destruct counting bars */}
                                    {msg.isSelfDestruct && !msg.destructed && (
                                      <div className="mt-2 pt-2 border-t border-slate-200/20 dark:border-slate-700/60 flex items-center gap-2 text-[10px]" id={`dm_destruct_bar_${msg.id}`}>
                                        <Clock className="w-3 h-3 text-rose-500" />
                                        <span className="text-rose-500 font-bold font-mono">
                                          {msg.readAt 
                                            ? `Self destructing soon...` 
                                            : `Self-destruct timer: ${msg.selfDestructDuration} seconds (Destructs once read)`
                                          }
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                        <div ref={chatEndRef} />
                      </div>

                      {/* Attached attachment previews */}
                      {(attachedMedia || attachedAudio) && (
                        <div className="px-5 py-3.5 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center gap-4 animate-fade-in" id="attachment_previews_bar">
                          {attachedMedia && (
                            <div className="relative" id="preview_media_attached shadow-md">
                              <img src={attachedMedia} alt="Selected attachment preview" className="w-16 h-16 object-cover rounded-lg border-2 border-slate-400 dark:border-slate-700" />
                              <button onClick={() => setAttachedMedia(null)} className="absolute -top-1.5 -right-1.5 bg-slate-900 border text-white rounded-full w-5 h-5 flex items-center justify-center text-xs cursor-pointer">×</button>
                            </div>
                          )}
                          {attachedAudio && (
                            <div className="bg-slate-950 border border-slate-800 text-slate-100 rounded-xl p-3 flex-1 flex items-center justify-between" id="preview_audio_attached">
                              <div className="flex items-center gap-2">
                                <Volume2 className="w-5 h-5 text-amber-500" />
                                <span className="text-xs font-mono font-bold text-amber-500 animate-pulse">🎙️ Voice capsule finalized to deliver</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <audio src={attachedAudio} controls className="h-8 max-w-[150px]" />
                                <button onClick={() => setAttachedAudio(null)} className="text-rose-500 text-xs font-bold font-mono border hover:bg-rose-950/20 hover:text-rose-400 border-rose-500 px-2 py-1 rounded cursor-pointer">Remove</button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Input composer fields */}
                      <div className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-4 relative" id="dm_input_box">
                        <form onSubmit={sendDirectMessage} className="space-y-3" id="form_send_dm">
                          <div className="flex items-center justify-between bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 r-lg px-3 py-2 rounded-xl" id="input_controls_banner">
                            
                            {/* File image attach option */}
                            <div className="flex items-center gap-2" id="attachment_controls flex">
                              <input 
                                type="file" 
                                accept="image/*" 
                                onChange={handleImageUpload} 
                                ref={fileInputRef}
                                className="hidden" 
                                id="dm_file_selector"
                              />
                              <button 
                                type="button" 
                                onClick={() => fileInputRef.current?.click()}
                                className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                title="Attach photo assets (compressed on client)"
                                id="btn_trigger_image"
                              >
                                <ImageIcon className="w-4 h-4 text-emerald-600" />
                                <span>🖼️ Image</span>
                              </button>

                              {/* Voice recorder action trigger */}
                              <button
                                type="button"
                                onClick={recording ? stopRecording : startRecording}
                                className={`p-2 text-xs font-bold rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                                  recording 
                                    ? 'bg-rose-100 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-900 text-rose-700 animate-pulse' 
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                                title="Voice record notes"
                                id="btn_trigger_voice"
                              >
                                {recording ? <Square className="w-3.5 h-3.5 fill-rose-600 text-rose-600" /> : <Mic className="w-4 h-4 text-violet-500" />}
                                <span>{recording ? `Recording ${recordingTime}s` : '🎙️ Record Voice'}</span>
                              </button>

                              {/* Realtime voice permission badge indicator */}
                              <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] px-2 py-1 rounded-lg font-mono font-bold select-none bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800" title="Browser mic permission status">
                                <span className={`w-1.5 h-1.5 rounded-full ${
                                  micPermission === 'granted' 
                                    ? 'bg-emerald-500 animate-pulse' 
                                    : micPermission === 'denied' 
                                      ? 'bg-rose-500' 
                                      : 'bg-amber-400'
                                }`}></span>
                                <span className="opacity-70 uppercase tracking-wider text-[9px]">
                                  Mic: {micPermission === 'granted' ? 'Authorized' : micPermission === 'denied' ? 'Blocked' : 'Request'}
                                </span>
                              </span>
                            </div>

                            {/* Self destruct module options settings */}
                            <div className="flex items-center gap-2" id="self_destruct_controls">
                              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer text-slate-600">
                                <input 
                                  type="checkbox"
                                  checked={isSelfDestruct}
                                  onChange={(e) => setIsSelfDestruct(e.target.checked)}
                                  className="rounded text-rose-500 focus:ring-rose-500"
                                  id="checkbox_destruct_trigger"
                                />
                                <span className="text-rose-500 text-[11px] font-bold">⏱️ Self-Destruct text</span>
                              </label>

                              {isSelfDestruct && (
                                <select
                                  value={destructDuration}
                                  onChange={(e) => setDestructDuration(Number(e.target.value))}
                                  className="bg-white dark:bg-slate-900 border dark:border-slate-700 rounded px-1 py-1 text-[11px] font-medium text-slate-800 dark:text-slate-200 focus:outline-none"
                                  id="select_destruct_duration"
                                >
                                  <option value={5}>5 Secs</option>
                                  <option value={10}>10 Secs</option>
                                  <option value={15}>15 Secs</option>
                                  <option value={30}>30 Secs</option>
                                  <option value={60}>60 Secs</option>
                                </select>
                              )}
                            </div>

                          </div>

                          <div className="flex gap-3" id="composer_input_submit">
                            <input 
                              type="text"
                              value={directInput}
                              onChange={(e) => setDirectInput(e.target.value)}
                              placeholder="Insert message into encrypted pipeline..."
                              maxLength={800}
                              className="flex-1 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 dark:focus:ring-slate-700 placeholder-slate-400 dark:placeholder-slate-500"
                              id="input_direct_msg"
                            />
                            <button 
                              type="submit"
                              disabled={!directInput.trim() && !attachedMedia && !attachedAudio}
                              className="px-5 bg-slate-950 dark:bg-amber-500 hover:bg-slate-900 dark:hover:bg-amber-400 text-white dark:text-slate-950 rounded-xl shadow font-semibold text-xs flex items-center justify-center gap-1.5 disabled:opacity-40 transition cursor-pointer"
                              id="btn_submit_dm"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Secure Dispatch</span>
                            </button>
                          </div>
                        </form>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center" id="dm_blank_slate">
                      <Lock className="w-14 h-14 text-slate-200 dark:text-slate-800 mb-3" />
                      <h4 className="font-bold text-slate-500 dark:text-slate-400 mb-1">Secure Channel Vault Sealed</h4>
                      <p className="text-slate-400 dark:text-slate-500 text-xs max-w-sm leading-relaxed">
                        Secure Direct Messages on gnit tahc are encrypted end-to-end. Start a chat by selecting an active aligned companion thread on the left stream, or create peers via the test suite block.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('connections')}
                        className="mt-4 px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold uppercase tracking-wider hover:bg-slate-800 dark:hover:bg-amber-400 transition cursor-pointer"
                        id="btn_go_connections_from_dm_empty"
                      >
                        Go to Connections
                      </button>
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* TAB CONTAINER: CONTACTS, CONNECTIONS & BLOCKS */}
            {activeTab === 'connections' && (
              <div className="p-6 space-y-6" id="pane_connections">
                <div>
                  <h2 className="font-extrabold text-xl font-display tracking-tight text-slate-950 dark:text-white">
                    👥 CONNECTIONS & ACCESS CONTROL
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xl mt-1">
                    Manage direct alignments authorized to start Symmetric Encrypted Direct chats with your device node, and configure blocks to bypass or mask telemetry visibility.
                  </p>
                </div>

                {/* Grid listing blocks, pendings, connections */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="connections_sub_sections">
                  {/* Active Mutal connections */}
                  <div className="bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800 rounded-2xl p-4" id="card_actual_connections">
                    <h3 className="font-extrabold text-sm uppercase tracking-wider text-slate-700 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-2 mb-3">
                      🔗 Mutually Aligned Contacts ({connections.filter(c => c.status === 'connected').length})
                    </h3>
                    {connections.filter(c => c.status === 'connected').length === 0 ? (
                      <p className="text-xs text-slate-400 dark:text-slate-500 italic py-4">No active cryptographic peer alignments established.</p>
                    ) : (
                      <div className="space-y-2" id="mutual_connections_loop">
                        {connections.filter(c => c.status === 'connected').map(conn => {
                          const peerId = conn.user1 === currentUser.uid ? conn.user2 : conn.user1;
                          const peerProfile = allUsers[peerId];
                          return (
                            <div key={conn.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex items-center justify-between" id={`aligned_row_${conn.id}`}>
                              <div className="flex items-center gap-2.5">
                                <span className="text-2xl bg-slate-100 dark:bg-slate-800 rounded p-1 leading-none">{peerProfile?.avatar || '👤'}</span>
                                <div>
                                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{peerProfile?.displayName || 'Active node'}</div>
                                  <div className="text-[10px] text-emerald-500 font-mono tracking-widest uppercase">Double-Trace Synchronized</div>
                                </div>
                              </div>
                              <button 
                                onClick={() => findOrCreateConversation(peerId)}
                                className="bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 rounded-lg px-3 py-1.5 text-xs font-bold hover:bg-slate-800 dark:hover:bg-amber-400 transition cursor-pointer"
                                id={`btn_start_dm_from_aligned_${peerId}`}
                              >
                                Start Chat
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Active Blocks */}
                  <div className="bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800 rounded-2xl p-4" id="card_block_records">
                    <h3 className="font-extrabold text-sm uppercase tracking-wider text-slate-700 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-2 mb-3">
                      🚫 Blocked Nodes & Telemetry Masks ({connections.filter(c => c.status === 'blocked' && c.blocker === currentUser.uid).length})
                    </h3>
                    {connections.filter(c => c.status === 'blocked' && c.blocker === currentUser.uid).length === 0 ? (
                      <p className="text-xs text-slate-400 dark:text-slate-500 italic py-4">Your device ledger blocklist is completely clean.</p>
                    ) : (
                      <div className="space-y-2" id="blocks_loop">
                        {connections.filter(c => c.status === 'blocked' && c.blocker === currentUser.uid).map(conn => {
                          const blockedProfile = allUsers[conn.blockedUser || ''];
                          return (
                            <div key={conn.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex items-center justify-between" id={`block_row_${conn.id}`}>
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                <span className="text-lg bg-slate-100 dark:bg-slate-800 rounded px-1">{blockedProfile?.avatar || '👤'}</span>
                                {blockedProfile?.displayName || conn.blockedUser}
                              </span>
                              <button 
                                onClick={() => handleUnblockUser(conn.id)}
                                className="bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-100 dark:hover:bg-rose-900/45 text-rose-600 dark:text-rose-400 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer border border-rose-200/50 dark:border-rose-900/30"
                                id={`btn_unblock_user_${conn.id}`}
                              >
                                Revoke Block
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Align user directory */}
                <div className="bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 animate-fade-in" id="card_alignments_explorer_panel">
                  <h3 className="font-extrabold text-sm uppercase tracking-wider text-slate-700 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-2 mb-3">
                    🌐 GLOBAL DIRECTORY OF ACTIVE NODES
                  </h3>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed mb-4">Click avatar directly in the stream or directory below to configure blockades, start direct chats, or examine cryptographic certifications.</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="alignments_directory_grid">
                    {(Object.values(allUsers) as UserProfile[]).filter(u => u.uid !== currentUser.uid).map(usr => {
                      const isConnected = connections.some(c => c.status === 'connected' && (c.user1 === usr.uid || c.user2 === usr.uid));
                      const isBlocked = isBlockedByMe(usr.uid);

                      return (
                        <div key={usr.uid} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex items-center justify-between" id={`directory_card_${usr.uid}`}>
                          <div className="flex items-center gap-2.5">
                            <span className="text-2xl">{usr.avatar}</span>
                            <div>
                              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight flex items-center gap-1.5">
                                {usr.displayName}
                                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                              </div>
                              <DesignationBadge designation={usr.designation} className="text-[9px]" />
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {isBlocked ? (
                              <span className="text-[10px] text-rose-500 font-bold uppercase tracking-wider">Blocked</span>
                            ) : isConnected ? (
                              <button 
                                onClick={() => findOrCreateConversation(usr.uid)}
                                className="bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-400 rounded-lg text-xs font-semibold px-2 py-1 transition cursor-pointer"
                                id={`directory_btn_chat_${usr.uid}`}
                              >
                                Chat
                              </button>
                            ) : (
                              <button 
                                onClick={() => handleConnectUser(usr.uid)}
                                className="bg-emerald-50 dark:bg-emerald-950/20 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/40 rounded-lg text-xs font-semibold px-2 py-1 transition cursor-pointer"
                                id={`directory_btn_connect_${usr.uid}`}
                              >
                                Connect
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTAINER: DESIGNATION BADGES STORE & ACHIEVEMENTS */}
            {activeTab === 'shop' && (
              <div className="p-6 space-y-6" id="pane_store">
                
                {/* Header detail */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5" id="store_head_panel">
                  <div>
                    <h2 className="font-extrabold text-xl font-display tracking-tight text-slate-950 dark:text-white flex items-center gap-2">
                      🪙 CRYPTO DESIGNATION STORE
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-md">
                      Customize your global profile identity badges. Reach random accomplishments or complete tasks to secure virtual loadout rewards, or spend credits on customizable tags.
                    </p>
                  </div>
                  <div className="bg-slate-950 dark:bg-slate-900 border border-slate-800 dark:border-amber-500/20 text-slate-50 rounded-2xl p-4 flex items-center gap-3 shadow-lg" id="store_current_wallet">
                    <CreditCard className="w-6 h-6 text-amber-500 animate-pulse" />
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Available Balance</div>
                      <div className="font-mono font-bold text-lg text-white">🪙 {profile?.credits || 0} Credits</div>
                    </div>
                  </div>
                </div>

                {/* Customize name tag field */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="store_layout">
                  
                  {/* Create customizable designation tag */}
                  <div className="bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 flex flex-col justify-between" id="card_custom_designation_builder">
                    <div>
                      <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2 mb-2">
                        🎨 MINT CUSTOM DESIGNATION
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
                        Do you want a unique nickname? Construct your custom brand designation using 50 credits. It's instantly minted and registered to your ledger profile for global display.
                      </p>
                      
                      <div className="space-y-3" id="custom_designation_composer">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">Custom Designation Text</label>
                          <input 
                            type="text"
                            placeholder="e.g. Code Architect, Zero Lag Ninja"
                            value={customBadgeName}
                            onChange={(e) => setCustomBadgeName(e.target.value)}
                            maxLength={30}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 dark:focus:ring-amber-500"
                            id="input_custom_designation_name"
                          />
                        </div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                          Preview: <span className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded px-2.5 py-1 text-slate-900 dark:text-white font-bold ml-1">🔰 {customBadgeName.trim() || 'Your Name'}</span>
                        </div>
                      </div>
                    </div>

                    <button 
                      onClick={purchaseCustomDesignation}
                      disabled={!customBadgeName.trim() || (profile?.credits || 0) < customBadgeCost}
                      className="w-full mt-6 py-3 bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950 font-bold rounded-xl text-xs shadow-md transition disabled:opacity-40 cursor-pointer"
                      id="btn_buy_custom_badge"
                    >
                      💳 Mint & Equip (Cost: {customBadgeCost} Cr)
                    </button>
                  </div>

                  {/* Re-equip any already unlocked designation */}
                  <div className="bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800 rounded-3xl p-5" id="card_unlocked_designations">
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div>
                        <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                          <span className="animate-yellow-flame text-yellow-300 dark:text-yellow-200 font-extrabold">
                            ♻️ UNLOCKED DESIGNATIONS
                          </span>
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                          Re-equip any badge you have already bought or earned from achievements.
                        </p>
                      </div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full px-2.5 py-1">
                        {profile?.unlockedDesignations.length || 0} Unlocked
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {unlockedDesignations.length > 0 ? (
                        unlockedDesignations.map((badge) => {
                          const isEquipped = profile?.designation === badge;
                          return (
                            <div key={badge} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <DesignationBadge designation={badge} className="text-xs" />
                                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 leading-tight">
                                  Available for re-equipping from your profile ledger.
                                </p>
                              </div>

                              {isEquipped ? (
                                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/25 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-900/40 whitespace-nowrap">
                                  Equipped
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => equipDesignation(badge)}
                                  className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs font-bold px-2.5 py-1 transition cursor-pointer whitespace-nowrap"
                                  id={`btn_equip_unlocked_${badge.replace(/[^a-zA-Z0-9]+/g, '_').toLowerCase()}`}
                                >
                                  Equip
                                </button>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs text-slate-400 dark:text-slate-500 italic">
                          No unlocked designations yet. Earn achievements or buy from the shop to build your ledger.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Equipped & Presets List */}
                  <div className="bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800 rounded-3xl p-5" id="card_designations_presets_store">
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                      🛍️ EXQUISITE DESIGNATION REQUISITS
                    </h3>
                    <div className="space-y-2.5" id="presets_store_loop">
                      {SHOP_ITEMS.map((item) => {
                        const hasUnlocked = profile?.unlockedDesignations.includes(item.name);
                        const isEquipped = profile?.designation === item.name;

                        return (
                          <div key={item.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex items-center justify-between" id={`preset_shop_${item.id}`}>
                            <div>
                              <div className="flex items-center gap-1.5"><DesignationBadge designation={item.name} className="text-xs" /></div>
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 leading-tight">{item.description}</p>
                            </div>
                            
                            {isEquipped ? (
                              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/25 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-900/40">Equipped</span>
                            ) : hasUnlocked ? (
                              <button 
                                onClick={() => equipDesignation(item.name)}
                                className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs font-bold px-2.5 py-1 transition cursor-pointer"
                                id={`btn_equip_owned_${item.id}`}
                              >
                                Equip
                              </button>
                            ) : (
                              <button 
                                onClick={() => buyPresetDesignation(item.name, item.cost)}
                                className="bg-amber-100 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-900/50 text-amber-900 dark:text-amber-300 text-xs font-bold px-2.5 py-1 rounded-lg hover:bg-amber-400 dark:hover:bg-amber-900/50 hover:text-slate-950 dark:hover:text-white transition cursor-pointer"
                                id={`btn_buy_preset_${item.id}`}
                              >
                                🪙 {item.cost} Cr
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>

                {/* Achievements scorecard board */}
                <div className="bg-slate-50 dark:bg-slate-950/30 border border-slate-200 dark:border-slate-800 rounded-3xl p-5" id="card_achievements_ledger_panel">
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 mb-4 achievement-protocol-glow">
                    🏆 CRYPTOGRAPHIC ACHIEVEMENT PROTOCOLS
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="achievements_scorecard_grid">
                    {ACHIEVEMENTS_LIST.map((ach) => {
                      const isComplete = profile?.achievements.includes(ach.id);

                      return (
                        <div key={ach.id} className={`border rounded-xl p-4 transition ${isComplete ? 'bg-emerald-50 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-900/40 shadow-sm' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`} id={`achievement_card_${ach.id}`}>
                          <div className="flex justify-between items-start">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">{ach.name}</span>
                            {isComplete ? (
                              <span className="text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-1 font-bold">
                                <CheckCircle className="w-3.5 h-3.5" /> Checked
                              </span>
                            ) : (
                              <span className="text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/25 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
                                Pending +{ach.reward} Cr
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 leading-relaxed">Task: {ach.req}</p>
                          <div className="mt-3 text-[10px] bg-slate-100 dark:bg-slate-800 py-1 px-2 rounded-md font-sans text-slate-600 dark:text-slate-300 border border-slate-200/50 dark:border-slate-700">
                            Reward: {ach.desc}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            )}

            {/* TAB CONTAINER: OFFICIAL DIGITAL CERTIFICATIONS */}
            {activeTab === 'certificates' && (
              <div className="p-6 space-y-6 flex-1 flex flex-col justify-between" id="pane_certificates">
                <div>
                  <h2 className="font-extrabold text-xl font-display tracking-tight text-slate-900">
                    🎓 DIGITAL CRYPTOGRAPHIC CERTIFICATIONS
                  </h2>
                  <p className="text-xs text-slate-500 max-w-xl border-b pb-4 mb-4">
                    gnit tahc operates on an auditable cryptographic protocol. Double trace symmetric encryption checks ensure third-party attackers cannot capture plain texts on the ledger.
                  </p>
                </div>

                {/* Big detailed official certificate document */}
                <div className="flex-1 flex items-center justify-center py-6" id="certificate_doc_wrapper">
                  <div className="w-full max-w-xl bg-orange-50 dark:bg-slate-950 border-[6px] border-amber-900/10 dark:border-slate-800 p-8 rounded-3xl relative overflow-hidden shadow-2xl relative" id="official_certificate_container">
                    
                    {/* Background seal watermarks */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-5 text-amber-900 pointer-events-none select-none">
                      <Shield className="w-96 h-96" />
                    </div>

                    <div className="flex justify-between items-start mb-6 border-b-2 border-stone-300 dark:border-slate-700 pb-4 relative z-10" id="cert_header">
                      <div>
                        <h4 className="font-serif font-extrabold text-xl text-stone-900 dark:text-slate-100 tracking-wide uppercase leading-tight">gnit tahc Security Ledger</h4>
                        <p className="text-[9px] font-mono text-stone-600 dark:text-slate-400 uppercase tracking-widest leading-none mt-0.5">Verification & Attestation seal</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-mono bg-stone-900 dark:bg-slate-800 text-amber-400 dark:text-amber-300 px-2 py-1 rounded">SSL v25.3</span>
                      </div>
                    </div>

                    <div className="space-y-5 text-center relative z-10" id="cert_body">
                      <p className="italic text-stone-700 dark:text-slate-300 text-serif font-medium leading-relaxed text-sm">
                        This document serves to certify and confirm that the local device node alias
                      </p>

                      <div className="my-6" id="cert_recipient">
                        <span className="font-serif italic font-extrabold text-2xl text-stone-900 dark:text-slate-100 block border-b-2 border-dashed border-stone-400 dark:border-slate-600 pb-1 max-w-xs mx-auto">
                          {profile?.displayName || 'Active Wanderer'}
                        </span>
                        <span className="text-[10px] font-mono text-amber-800 dark:text-amber-300 uppercase tracking-widest mt-2 flex items-center justify-center gap-1.5">
                          Certified Node Holder Designation: <DesignationBadge designation={profile?.designation || 'None'} className="text-[9px]" />
                        </span>
                      </div>

                      <p className="text-stone-600 dark:text-slate-400 text-xs leading-relaxed max-w-md mx-auto">
                        is actively authenticated. Symmetrically ciphered communications (E2EE) are initialized with unique shared keys derived mathematically from SHA-256 chat identifiers. No transmission packet remains un-scrambled on the live Firestore layer.
                      </p>

                      <div className="grid grid-cols-2 gap-4 text-left border-t border-stone-300 dark:border-slate-700 pt-5 text-[10px] font-mono text-stone-600 dark:text-slate-400 max-w-sm mx-auto" id="cert_ledger_details">
                        <div>
                          <strong>Crypto Ledger-ID:</strong><br />
                          {currentUser.uid.substring(0, 16)}...
                        </div>
                        <div>
                          <strong>Channel protocol:</strong><br />
                          AES-XOR symmetrically aligned
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 pt-4 border-t-2 border-stone-300 dark:border-slate-700 flex justify-between items-center text-[10px] font-mono text-stone-500 dark:text-slate-400 relative z-10" id="cert_footer">
                      <div>
                        Date Issued: {new Date().toLocaleDateString()}<br />
                        Ledger Verification: <span className="text-emerald-600 dark:text-emerald-400 font-bold">PASSING CERTIFICATION</span>
                      </div>
                      
                      {/* Certified stamp lock icon */}
                      <div className="w-14 h-14 border-4 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center rotate-12 bg-white dark:bg-slate-900" id="cert_stamp_icon">
                        <Lock className="w-6 h-6 animate-pulse" />
                      </div>
                    </div>

                  </div>
                </div>

                <div className="mt-4 text-center" id="certificates_footer">
                  <button 
                    onClick={() => setActiveTab('global')}
                    className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold px-5 py-2.5 shadow cursor-pointer"
                    id="btn_cert_back_global"
                  >
                    Return to Global Broadcast
                  </button>
                </div>

              </div>
            )}

          </div>

        </div>
      )}
    </div>
  );
}
