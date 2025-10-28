import React, { useState, useCallback, useEffect, useRef } from 'react';
import { jwtDecode } from 'jwt-decode';
import { generateWallpapers } from './services/geminiService';
import { GeneratedImage, AspectRatio, User, HistoryItem } from './types';
import PromptForm from './components/PromptForm';
import LoadingSpinner from './components/LoadingSpinner';
import FullScreenModal from './components/FullScreenModal';
import { SparklesIcon, HistoryIcon, LogoutIcon, TrashIcon } from './components/icons';
import AdminLogin from './components/admin/AdminLogin';
import AdminDashboard from './components/admin/AdminDashboard';

// FIX: Add type definitions for Google Identity Services to fix 'google' does not exist on type 'Window' errors.
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (response: any) => void; }) => void;
          prompt: () => void;
          disableAutoSelect: () => void;
          renderButton: (
            parent: HTMLElement,
            options: { theme?: string; size?: string; type?: string; text?: string; }
          ) => void;
        };
      };
    };
  }
}

// --- Real Google Authentication Hook ---

// IMPORTANT: Replace this with your own Google Client ID
const GOOGLE_CLIENT_ID = "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com";

interface DecodedJwt {
  sub: string;
  name: string;
  email: string;
  picture: string;
}

const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Check for a stored user session
    try {
      const storedUser = localStorage.getItem('vibepaper-user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error("Failed to parse user from localStorage", error);
      localStorage.removeItem('vibepaper-user');
    }

    // Initialize Google Sign-In
    if (window.google) {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
      });
    } else {
        console.error("Google Identity Services script not loaded.");
    }

  }, []);

  const handleCredentialResponse = (response: any) => {
    try {
      const decoded: DecodedJwt = jwtDecode(response.credential);
      const loggedInUser: User = {
        id: decoded.sub,
        name: decoded.name,
        email: decoded.email,
        avatar: decoded.picture,
      };
      localStorage.setItem('vibepaper-user', JSON.stringify(loggedInUser));
      setUser(loggedInUser);
      
      // Add user to the list of all users for admin analytics
      const allUsers = JSON.parse(localStorage.getItem('vibepaper-all-users') || '{}');
      if (!allUsers[loggedInUser.id]) {
        allUsers[loggedInUser.id] = { name: loggedInUser.name, email: loggedInUser.email };
        localStorage.setItem('vibepaper-all-users', JSON.stringify(allUsers));
      }

    } catch (error) {
      console.error("Error decoding JWT or setting user:", error);
    }
  };

  const login = () => {
    // This function is now just a placeholder; the button itself triggers the login.
    // We could use this for a custom-styled button prompt if needed.
    if (window.google) {
      window.google.accounts.id.prompt();
    }
  };

  const logout = () => {
    if (window.google) {
      window.google.accounts.id.disableAutoSelect();
    }
    localStorage.removeItem('vibepaper-user');
    setUser(null);
  };

  return { user, login, logout, handleCredentialResponse };
};


// --- History Service ---
const historyService = {
  getHistory: (userId: string): HistoryItem[] => {
    try {
      const historyJson = localStorage.getItem(`vibepaper-history-${userId}`);
      return historyJson ? JSON.parse(historyJson) : [];
    } catch (error) {
      console.error("Failed to parse history", error);
      return [];
    }
  },
  addHistoryItem: (userId: string, item: Omit<HistoryItem, 'id' | 'createdAt'>) => {
    const history = historyService.getHistory(userId);
    const newItem: HistoryItem = {
      ...item,
      id: `${Date.now()}`,
      createdAt: Date.now(),
    };
    const newHistory = [newItem, ...history];
    localStorage.setItem(`vibepaper-history-${userId}`, JSON.stringify(newHistory));
    return newHistory;
  },
  deleteHistoryItem: (userId: string, itemId: string) => {
    const history = historyService.getHistory(userId);
    const newHistory = history.filter((item) => item.id !== itemId);
    localStorage.setItem(`vibepaper-history-${userId}`, JSON.stringify(newHistory));
    return newHistory;
  },
   getAllHistory: (): HistoryItem[] => {
    const allUsers = JSON.parse(localStorage.getItem('vibepaper-all-users') || '{}');
    let allHistory: HistoryItem[] = [];
    for (const userId in allUsers) {
      allHistory = allHistory.concat(historyService.getHistory(userId));
    }
    return allHistory;
  },
};

// --- Helper for file to base64 conversion ---
const fileToBase64 = (file: File): Promise<{ data: string; mimeType: string }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const result = reader.result as string;
            const base64Data = result.split(',')[1];
            resolve({ data: base64Data, mimeType: file.type });
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(file);
    });
};


const App: React.FC = () => {
  const { user, logout } = useAuth();
  const [prompt, setPrompt] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [numberOfImages, setNumberOfImages] = useState<number>(4);
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
  const [view, setView] = useState<'generator' | 'history' | 'admin'>('generator');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [uploadedImage, setUploadedImage] = useState<{ data: string; mimeType: string } | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(false);

  const googleButtonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) {
      setHistory(historyService.getHistory(user.id));
    } else {
      setHistory([]);
    }
  }, [user]);
  
  useEffect(() => {
    // Render the Google Sign-In button when the component mounts and the ref is available
    if (window.google && googleButtonRef.current) {
        window.google.accounts.id.renderButton(
            googleButtonRef.current,
            { theme: "outline", size: "large", type: "standard", text: "signin_with" }
        );
    }
  }, []);

  const handleGenerate = useCallback(async (currentPrompt: string, currentRatio: AspectRatio, currentNumImages: number) => {
    setView('generator');
    setIsLoading(true);
    setError(null);
    setImages([]);
    
    try {
      const imageUrls = await generateWallpapers(currentPrompt, currentRatio, currentNumImages, uploadedImage ?? undefined);
      const newImages: GeneratedImage[] = imageUrls.map((url, index) => ({
        id: `${Date.now()}-${index}`,
        url,
        prompt: currentPrompt,
      }));
      setImages(newImages);

      if (user) {
        const newHistory = historyService.addHistoryItem(user.id, {
          prompt: currentPrompt,
          aspectRatio: currentRatio,
          numberOfImages: currentNumImages,
          images: newImages,
          baseImage: imagePreview ?? undefined,
        });
        setHistory(newHistory);
      }

    } catch (err: any) {
      setError(err.message || 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [user, uploadedImage, imagePreview]);

  const handleRemix = useCallback((remixPrompt: string) => {
    setSelectedImage(null);
    setPrompt(remixPrompt);
    handleGenerate(remixPrompt, aspectRatio, numberOfImages);
  }, [handleGenerate, aspectRatio, numberOfImages]);
  
  const handleImageUpload = async (file: File) => {
    try {
      const { data, mimeType } = await fileToBase64(file);
      setUploadedImage({ data, mimeType });
      setImagePreview(URL.createObjectURL(file));
      setNumberOfImages(1);
    } catch (error) {
      console.error("Error processing image upload:", error);
      setError("Failed to read the uploaded image.");
    }
  };

  const handleImageRemove = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setUploadedImage(null);
    setImagePreview(null);
    setNumberOfImages(4);
  };

  const handleDownload = (url: string) => {
    const imageToDownload = images.find(img => img.url === url) || selectedImage;
    if (!imageToDownload) return;

    const link = document.createElement('a');
    link.href = url;
    const fileName = imageToDownload.prompt.replace(/\s+/g, '_').toLowerCase() || 'wallpaper';
    link.download = `${fileName}_${Date.now()}.jpeg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteHistory = (itemId: string) => {
    if (user && window.confirm("Are you sure you want to delete this history item?")) {
      const newHistory = historyService.deleteHistoryItem(user.id, itemId);
      setHistory(newHistory);
    }
  };

  const handleUseHistorySettings = (item: HistoryItem) => {
      handleImageRemove();
      setPrompt(item.prompt);
      setAspectRatio(item.aspectRatio);
      setNumberOfImages(item.numberOfImages);
      
      if (item.baseImage) {
        setImagePreview(item.baseImage);
        const mimeType = item.baseImage.match(/data:(.*);base64,/)?.[1] || 'image/jpeg';
        const data = item.baseImage.split(',')[1];
        setUploadedImage({ data, mimeType });
      }
      
      setView('generator');
      setImages([]);
      setError(null);
  };

  const handleLogout = () => {
    logout();
    setView('generator');
  };
  
  const InitialStateDisplay: React.FC = () => (
    <div className="text-center p-8 flex flex-col items-center justify-center h-full">
      <SparklesIcon className="w-16 h-16 text-violet-400 mb-4" />
      <h2 className="text-2xl font-bold text-white">Welcome to VibePaper AI</h2>
      <p className="mt-2 text-lg text-gray-400 max-w-md">
        Describe a vibe or upload an image to create a new scene. {user ? "Your creations will be saved to your history." : "Login to save and view your history."}
      </p>
    </div>
  );
  
  const HistoryDisplay: React.FC = () => (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold text-center">Your Generation History</h2>
      {history.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {history.map(item => (
            <div key={item.id} className="bg-gray-800 rounded-lg shadow-lg overflow-hidden flex flex-col group">
              <div className="relative">
                <img src={item.images[0].url} alt={item.prompt} className="w-full h-48 object-cover" />
                {item.baseImage && (
                  <div className="absolute bottom-2 right-2 flex items-center bg-black/60 backdrop-blur-sm rounded-full p-1 border border-gray-600">
                    <img src={item.baseImage} alt="Base" className="w-6 h-6 rounded-full object-cover"/>
                    <span className="text-xs text-white ml-1.5 mr-2">Remix</span>
                  </div>
                )}
              </div>
              <div className="p-4 flex flex-col flex-grow">
                <p className="text-sm text-gray-300 flex-grow line-clamp-3">"{item.prompt}"</p>
                <div className="text-xs text-gray-400 mt-2 space-y-1">
                  <p>{new Date(item.createdAt).toLocaleString()}</p>
                  <p>{item.numberOfImages} image{item.numberOfImages > 1 ? 's' : ''} • {item.aspectRatio}</p>
                </div>
              </div>
              <div className="p-2 bg-gray-700/50 flex items-center justify-between gap-2">
                <button onClick={() => handleUseHistorySettings(item)} className="flex items-center gap-2 px-3 py-2 text-xs bg-violet-600 text-white font-semibold rounded-md hover:bg-violet-700 transition-colors w-full justify-center">
                  <SparklesIcon className="w-4 h-4"/> Use Settings
                </button>
                <button onClick={() => handleDeleteHistory(item.id)} className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-900/50 rounded-md transition-colors">
                  <TrashIcon className="w-4 h-4"/>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center text-gray-400">You have no saved creations yet. Start generating some wallpapers!</p>
      )}
    </div>
  );

  const renderContent = () => {
    if (view === 'admin') {
        const allUsers = JSON.parse(localStorage.getItem('vibepaper-all-users') || '{}');
        const userCount = Object.keys(allUsers).length;
        const allHistory = historyService.getAllHistory();

        return isAdminLoggedIn ? 
            <AdminDashboard history={allHistory} userCount={userCount} /> : 
            <AdminLogin onLoginSuccess={() => setIsAdminLoggedIn(true)} />;
    }
    if (view === 'history') {
        return <HistoryDisplay />;
    }
    // Default to 'generator' view
    return (
        <>
            {isLoading ? (
              <LoadingSpinner />
            ) : error ? (
              <div className="text-center text-red-400 bg-red-900/50 p-4 rounded-lg">
                <p className="font-bold">Oops! Something went wrong.</p>
                <p>{error}</p>
              </div>
            ) : images.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {images.map((image) => (
                  <div
                    key={image.id}
                    className="group relative cursor-pointer aspect-[9/16] overflow-hidden rounded-lg shadow-lg"
                    onClick={() => setSelectedImage(image)}
                  >
                    <img
                      src={image.url}
                      alt={image.prompt}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-opacity"></div>
                  </div>
                ))}
              </div>
            ) : (
              <InitialStateDisplay />
            )}
        </>
    );
  };


  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
      <header className="flex items-center justify-between p-4 border-b border-gray-800">
        <button onClick={() => setView('generator')} className="text-left cursor-pointer">
            <h1 className="text-2xl md:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-violet-600">
            VibePaper AI
            </h1>
        </button>
        <div className="flex items-center gap-4">
            <button onClick={() => setView('admin')} className="text-gray-300 hover:text-white transition-colors text-sm font-medium">
                Admin
            </button>
            <div className="w-px h-6 bg-gray-700"></div>
            {user ? (
            <>
                <button onClick={() => setView('history')} className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors">
                    <HistoryIcon className="w-5 h-5"/>
                    <span className="hidden sm:inline">History</span>
                </button>
                <button onClick={handleLogout} className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors">
                    <LogoutIcon className="w-5 h-5"/>
                    <span className="hidden sm:inline">Logout</span>
                </button>
                <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full" />
            </>
            ) : (
               <div ref={googleButtonRef}></div>
            )}
        </div>
      </header>
      
      <main className="flex-grow container mx-auto px-4 py-8 pb-48 md:pb-8">
        {renderContent()}
      </main>

      {view === 'generator' && (
        <PromptForm
            onSubmit={handleGenerate}
            isLoading={isLoading}
            aspectRatio={aspectRatio}
            setAspectRatio={setAspectRatio}
            numberOfImages={numberOfImages}
            setNumberOfImages={setNumberOfImages}
            onImageUpload={handleImageUpload}
            onImageRemove={handleImageRemove}
            imagePreview={imagePreview}
            prompt={prompt}
            setPrompt={setPrompt}
        />
      )}
      
      {selectedImage && (
        <FullScreenModal
          image={selectedImage}
          onClose={() => setSelectedImage(null)}
          onRemix={handleRemix}
          onDownload={handleDownload}
        />
      )}
    </div>
  );
};

export default App;
