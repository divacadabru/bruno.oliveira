'use client';
import { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '@/firebase';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import Image from 'next/image';
import { motion } from 'motion/react';
import { useAuth } from '@/hooks/useAuth';
import { AdminDashboard, Product } from '@/components/AdminDashboard';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export default function Home() {
  const { user, isAdmin, loading, login, logout } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<Product[]>([]);
  const [activeTab, setActiveTab] = useState('store');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const prods = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(prods);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'products');
    });
    return () => unsubscribe();
  }, []);

  const addToCart = (product: Product) => {
    setCart([...cart, product]);
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const offers = products.filter(p => p.isOffer);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="bg-background min-h-screen font-body text-on-surface">
        {/* Header */}
        <header className="bg-surface/80 backdrop-blur-md flex flex-col w-full px-4 py-3 gap-3 sticky top-0 z-50 border-b border-outline-variant/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-primary">menu</span>
              <h1 className="font-headline font-bold text-xl text-primary">Matilha dos Nós</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <span className="material-symbols-outlined text-primary">shopping_cart</span>
                {cart.length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-error text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-full">
                    {cart.length}
                  </span>
                )}
              </div>
              {user ? (
                <button onClick={logout} className="text-xs font-bold text-primary uppercase">Sair</button>
              ) : (
                <button onClick={login} className="text-xs font-bold text-primary uppercase">Login</button>
              )}
            </div>
          </div>
          <div className="relative w-full">
            <input
              className="w-full bg-surface-container-lowest border-none rounded-full py-3 px-12 text-sm shadow-sm focus:ring-2 focus:ring-primary"
              placeholder="Buscar na Matilha..."
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline">search</span>
          </div>
        </header>

        <main className="pb-24">
          {activeTab === 'store' && (
            <>
              {/* Hero Banner */}
              <section className="px-4 mt-4">
                <div className="relative w-full h-48 rounded-3xl overflow-hidden bg-primary-container">
                  <Image
                    src="https://picsum.photos/seed/pet-craft/800/400"
                    alt="Destaque Matilha"
                    fill
                    className="object-cover mix-blend-overlay opacity-90"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 p-6 flex flex-col justify-center bg-gradient-to-r from-primary/60 to-transparent">
                    <span className="text-on-primary font-bold text-[10px] uppercase tracking-widest mb-1">Coleção Artesanal</span>
                    <h2 className="font-headline text-2xl text-white font-bold leading-tight">Nós que unem,<br/>estilo que destaca.</h2>
                    <button className="mt-3 bg-surface-container-lowest text-primary font-bold px-4 py-2 rounded-xl text-sm w-max transition-all hover:scale-105">
                      Ver Ofertas
                    </button>
                  </div>
                </div>
              </section>

              {/* Categories */}
              <section className="mt-6">
                <div className="flex overflow-x-auto gap-6 px-4 hide-scrollbar">
                  {['Leather', 'Rope', 'Accessories', 'Novidades', 'Ofertas'].map((cat, i) => (
                    <div key={cat} className="flex flex-col items-center gap-2 flex-shrink-0">
                      <div className={`w-14 h-14 rounded-full flex items-center justify-center ${i === 3 ? 'bg-secondary-container text-secondary' : i === 4 ? 'bg-error-container text-error' : 'bg-surface-container-high text-primary'}`}>
                        <span className="material-symbols-outlined text-2xl">
                          {i === 0 ? 'label' : i === 1 ? 'waves' : i === 2 ? 'pets' : i === 3 ? 'new_releases' : 'local_offer'}
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-on-surface">{cat}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Offers */}
              {offers.length > 0 && (
                <section className="mt-8 bg-surface-container-low py-6 px-4">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-headline text-lg font-bold text-on-surface">Ofertas do Dia</h3>
                    <button className="text-primary text-[10px] font-bold uppercase tracking-wider">Ver Tudo</button>
                  </div>
                  <div className="flex gap-4 overflow-x-auto hide-scrollbar">
                    {offers.map(product => (
                      <div key={product.id} className="bg-surface-container-lowest rounded-2xl p-3 shadow-sm flex flex-col min-w-[160px] w-[160px]">
                        <div className="relative h-32 mb-3 bg-surface-variant rounded-xl overflow-hidden">
                          <Image src={product.imageUrl} alt={product.name} fill className="object-cover" referrerPolicy="no-referrer" />
                          <span className="absolute top-2 left-2 bg-error text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Oferta</span>
                        </div>
                        <h4 className="text-[11px] font-bold text-on-surface line-clamp-2 h-8">{product.name}</h4>
                        <div className="mt-2 flex items-baseline gap-1">
                          <span className="text-sm font-bold text-on-surface">R$ {(product.price * (1 - (product.discountPercentage || 0) / 100)).toFixed(2)}</span>
                          <span className="text-[9px] text-secondary font-bold">{product.discountPercentage}% OFF</span>
                        </div>
                        <button 
                          onClick={() => addToCart(product)}
                          className="mt-2 bg-primary text-on-primary text-[10px] font-bold py-1.5 rounded-lg"
                        >
                          Adicionar
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* All Products */}
              <section className="mt-8 px-4">
                <h3 className="font-headline text-lg font-bold text-on-surface mb-4">Inspirado na sua busca</h3>
                <div className="grid grid-cols-2 gap-4">
                  {filteredProducts.map(product => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      key={product.id}
                      className="bg-surface-container-lowest rounded-3xl p-3 shadow-sm border border-outline-variant/10"
                    >
                      <div className="relative h-40 mb-3 bg-surface-variant rounded-2xl overflow-hidden">
                        <Image src={product.imageUrl} alt={product.name} fill className="object-cover" referrerPolicy="no-referrer" />
                      </div>
                      <h4 className="text-xs font-bold text-on-surface line-clamp-1">{product.name}</h4>
                      <span className="text-sm font-bold text-on-surface mt-1 block">R$ {product.price.toFixed(2)}</span>
                      <p className="text-[9px] text-on-surface-variant mt-0.5">{product.category}</p>
                      <button 
                        onClick={() => addToCart(product)}
                        className="mt-3 w-full bg-surface-container-high text-primary text-[10px] font-bold py-2 rounded-xl transition-colors hover:bg-primary hover:text-on-primary"
                      >
                        Adicionar ao Carrinho
                      </button>
                    </motion.div>
                  ))}
                </div>
              </section>
            </>
          )}

          {activeTab === 'account' && (
            <div className="px-4 mt-6">
              {!user ? (
                <div className="text-center py-20">
                  <span className="material-symbols-outlined text-6xl text-outline-variant mb-4">account_circle</span>
                  <h2 className="text-xl font-headline font-bold mb-2">Acesse sua conta</h2>
                  <p className="text-sm text-on-surface-variant mb-6">Faça login para ver seus pedidos e gerenciar sua conta.</p>
                  <button onClick={login} className="bg-primary text-on-primary px-10 py-3 rounded-full font-bold">Entrar com Google</button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center gap-4 p-4 bg-surface-container-low rounded-3xl">
                    <div className="w-16 h-16 relative rounded-full overflow-hidden border-2 border-primary">
                      <Image src={user.photoURL || 'https://picsum.photos/seed/user/100/100'} alt="User" fill className="object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div>
                      <h2 className="font-headline font-bold text-lg">{user.displayName}</h2>
                      <p className="text-xs text-on-surface-variant">{user.email}</p>
                      {isAdmin && <span className="text-[10px] font-bold text-primary uppercase tracking-widest">Administrador</span>}
                    </div>
                  </div>

                  {isAdmin && <AdminDashboard />}

                  <div className="grid grid-cols-1 gap-2">
                    {['Meus Pedidos', 'Endereços', 'Pagamentos', 'Notificações', 'Ajuda'].map(item => (
                      <button key={item} className="flex items-center justify-between p-4 bg-surface-container-lowest rounded-2xl border border-outline-variant/10">
                        <span className="text-sm font-medium">{item}</span>
                        <span className="material-symbols-outlined text-outline">chevron_right</span>
                      </button>
                    ))}
                  </div>
                  
                  <button onClick={logout} className="w-full py-4 text-error font-bold text-sm">Sair da Conta</button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'cart' && (
            <div className="px-4 mt-6">
              <h2 className="text-2xl font-headline font-bold text-primary mb-6">Seu Carrinho</h2>
              {cart.length === 0 ? (
                <div className="text-center py-20">
                  <span className="material-symbols-outlined text-6xl text-outline-variant mb-4">shopping_basket</span>
                  <p className="text-on-surface-variant">Seu carrinho está vazio.</p>
                  <button onClick={() => setActiveTab('store')} className="mt-4 text-primary font-bold">Continuar Comprando</button>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map((item, i) => (
                    <div key={i} className="flex gap-4 p-3 bg-surface-container-lowest rounded-2xl border border-outline-variant/10">
                      <div className="w-20 h-20 relative rounded-xl overflow-hidden flex-shrink-0">
                        <Image src={item.imageUrl} alt={item.name} fill className="object-cover" referrerPolicy="no-referrer" />
                      </div>
                      <div className="flex-grow">
                        <h4 className="text-sm font-bold">{item.name}</h4>
                        <p className="text-xs text-on-surface-variant">R$ {item.price.toFixed(2)}</p>
                      </div>
                      <button onClick={() => setCart(cart.filter((_, idx) => idx !== i))} className="text-error">
                        <span className="material-symbols-outlined">delete</span>
                      </button>
                    </div>
                  ))}
                  <div className="mt-8 p-6 bg-surface-container-high rounded-3xl">
                    <div className="flex justify-between mb-2">
                      <span className="text-sm">Subtotal</span>
                      <span className="font-bold">R$ {cart.reduce((acc, item) => acc + item.price, 0).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between mb-6">
                      <span className="text-sm">Frete</span>
                      <span className="text-secondary font-bold">Grátis</span>
                    </div>
                    <button className="w-full bg-primary text-on-primary py-4 rounded-full font-bold text-lg shadow-lg shadow-primary/20">
                      Finalizar Compra
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        {/* Navigation */}
        <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-4 pb-8 pt-3 bg-surface/90 backdrop-blur-xl border-t border-outline-variant/10">
          <button 
            onClick={() => setActiveTab('store')}
            className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'store' ? 'text-primary' : 'text-on-surface-variant'}`}
          >
            <span className={`material-symbols-outlined ${activeTab === 'store' ? 'fill-1' : ''}`}>storefront</span>
            <span className="text-[10px] font-bold uppercase tracking-tighter">Loja</span>
          </button>
          <button 
            onClick={() => setActiveTab('cart')}
            className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'cart' ? 'text-primary' : 'text-on-surface-variant'}`}
          >
            <div className="relative">
              <span className={`material-symbols-outlined ${activeTab === 'cart' ? 'fill-1' : ''}`}>shopping_bag</span>
              {cart.length > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 bg-error rounded-full"></span>}
            </div>
            <span className="text-[10px] font-bold uppercase tracking-tighter">Carrinho</span>
          </button>
          <button 
            onClick={() => setActiveTab('account')}
            className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'account' ? 'text-primary' : 'text-on-surface-variant'}`}
          >
            <span className={`material-symbols-outlined ${activeTab === 'account' ? 'fill-1' : ''}`}>person</span>
            <span className="text-[10px] font-bold uppercase tracking-tighter">Conta</span>
          </button>
        </nav>
      </div>
    </ErrorBoundary>
  );
}
