'use client';
import { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType, storage } from '@/firebase';
import { collection, onSnapshot, query, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Image from 'next/image';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  category: 'Leather' | 'Rope' | 'Accessories';
  isOffer?: boolean;
  discountPercentage?: number;
  createdAt: any;
}

export function AdminDashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState<Partial<Product>>({
    name: '',
    description: '',
    price: 0,
    imageUrl: '',
    category: 'Leather',
    isOffer: false,
    discountPercentage: 0
  });

  useEffect(() => {
    const q = query(collection(db, 'products'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const prods = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(prods);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'products');
    });
    return () => unsubscribe();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const storageRef = ref(storage, `products/${Date.now()}_${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);
      setFormData({ ...formData, imageUrl: downloadURL });
    } catch (error) {
      console.error('Upload error:', error);
      alert('Erro ao subir imagem. Verifique as permissões do Firebase Storage.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.imageUrl) {
      alert('Por favor, suba uma imagem primeiro.');
      return;
    }
    try {
      if (isEditing) {
        await updateDoc(doc(db, 'products', isEditing), {
          ...formData,
          updatedAt: serverTimestamp()
        });
        setIsEditing(null);
      } else {
        await addDoc(collection(db, 'products'), {
          ...formData,
          createdAt: serverTimestamp()
        });
      }
      setFormData({ name: '', description: '', price: 0, imageUrl: '', category: 'Leather', isOffer: false, discountPercentage: 0 });
    } catch (error) {
      handleFirestoreError(error, isEditing ? OperationType.UPDATE : OperationType.CREATE, 'products');
    }
  };

  const handleEdit = (product: Product) => {
    setIsEditing(product.id);
    setFormData(product);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este produto?')) {
      try {
        await deleteDoc(doc(db, 'products', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, 'products');
      }
    }
  };

  return (
    <div className="p-6 bg-surface-container-low rounded-3xl">
      <h2 className="text-2xl font-headline font-bold text-primary mb-6">Painel do Administrador</h2>
      
      <form onSubmit={handleSubmit} className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm mb-8 border border-outline-variant/20">
        <h3 className="text-lg font-bold mb-4">{isEditing ? 'Editar Produto' : 'Novo Produto'}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Nome do Produto"
            className="p-3 rounded-xl bg-surface-container border-none focus:ring-2 focus:ring-primary"
            value={formData.name}
            onChange={e => setFormData({...formData, name: e.target.value})}
            required
          />
          <input
            type="number"
            placeholder="Preço"
            className="p-3 rounded-xl bg-surface-container border-none focus:ring-2 focus:ring-primary"
            value={formData.price}
            onChange={e => setFormData({...formData, price: parseFloat(e.target.value)})}
            required
          />
          <div className="md:col-span-2 flex flex-col gap-2">
            <label className="text-sm font-bold text-on-surface-variant">Imagem do Produto</label>
            <div className="flex items-center gap-4">
              <label className="flex-grow cursor-pointer bg-surface-container p-3 rounded-xl border-2 border-dashed border-outline-variant/30 hover:border-primary transition-colors flex items-center justify-center gap-2">
                <span className="material-symbols-outlined">{uploading ? 'sync' : 'cloud_upload'}</span>
                <span className="text-sm">{uploading ? 'Subindo...' : 'Clique para subir imagem'}</span>
                <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} disabled={uploading} />
              </label>
              {formData.imageUrl && (
                <div className="w-12 h-12 relative rounded-lg overflow-hidden border border-outline-variant">
                  <Image src={formData.imageUrl} alt="Preview" fill className="object-cover" />
                </div>
              )}
            </div>
          </div>
          <select
            className="p-3 rounded-xl bg-surface-container border-none focus:ring-2 focus:ring-primary"
            value={formData.category}
            onChange={e => setFormData({...formData, category: e.target.value as any})}
            required
          >
            <option value="Leather">Leather</option>
            <option value="Rope">Rope</option>
            <option value="Accessories">Accessories</option>
          </select>
          <textarea
            placeholder="Descrição"
            className="p-3 rounded-xl bg-surface-container border-none focus:ring-2 focus:ring-primary md:col-span-2"
            value={formData.description}
            onChange={e => setFormData({...formData, description: e.target.value})}
          />
          <div className="flex items-center gap-4 md:col-span-2">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isOffer}
                onChange={e => setFormData({...formData, isOffer: e.target.checked})}
              />
              Em Oferta?
            </label>
            {formData.isOffer && (
              <input
                type="number"
                placeholder="% Desconto"
                className="p-3 rounded-xl bg-surface-container border-none focus:ring-2 focus:ring-primary w-32"
                value={formData.discountPercentage}
                onChange={e => setFormData({...formData, discountPercentage: parseFloat(e.target.value)})}
              />
            )}
          </div>
        </div>
        <div className="mt-6 flex gap-3">
          <button type="submit" className="bg-primary text-on-primary px-8 py-2 rounded-full font-bold transition-transform hover:scale-105">
            {isEditing ? 'Salvar Alterações' : 'Adicionar Produto'}
          </button>
          {isEditing && (
            <button type="button" onClick={() => setIsEditing(null)} className="bg-surface-variant text-on-surface-variant px-8 py-2 rounded-full font-bold">
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="grid grid-cols-1 gap-4">
        {products.map(product => (
          <div key={product.id} className="bg-surface-container-lowest p-4 rounded-2xl flex items-center gap-4 shadow-sm border border-outline-variant/10">
            <div className="w-20 h-20 relative rounded-xl overflow-hidden flex-shrink-0">
              <Image src={product.imageUrl} alt={product.name} fill className="object-cover" referrerPolicy="no-referrer" />
            </div>
            <div className="flex-grow">
              <h4 className="font-bold text-on-surface">{product.name}</h4>
              <p className="text-xs text-on-surface-variant">R$ {product.price.toFixed(2)} - {product.category}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => handleEdit(product)} className="p-2 text-primary hover:bg-primary/10 rounded-full">
                <span className="material-symbols-outlined">edit</span>
              </button>
              <button onClick={() => handleDelete(product.id)} className="p-2 text-error hover:bg-error/10 rounded-full">
                <span className="material-symbols-outlined">delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
