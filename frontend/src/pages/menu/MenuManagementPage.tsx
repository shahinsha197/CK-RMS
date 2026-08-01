import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Utensils, Check, X, ShieldAlert, Upload, Image as ImageIcon, GripVertical, ArrowUp, ArrowDown } from 'lucide-react';
import { api } from '../../services/api';
import { Category, MenuItem, InventoryType } from '../../types';
import { Modal } from '../../components/Modal';
import { getImageUrl } from '../../utils/imageUrl';


export const MenuManagementPage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Drag and Drop States
  const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);
  const [draggedCategoryIndex, setDraggedCategoryIndex] = useState<number | null>(null);

  // Category Modal State
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Category Manage Modal
  const [showManageCatModal, setShowManageCatModal] = useState(false);

  const handleOpenCreateCategoryModal = () => {
    setEditingCategory(null);
    setCatName('');
    setCatDesc('');
    setShowCatModal(true);
  };

  const handleOpenEditCategoryModal = (cat: Category) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatDesc(cat.description || '');
    setShowCatModal(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await api.put(`/menu/categories/${editingCategory.id}`, {
          name: catName,
          description: catDesc,
          display_order: editingCategory.display_order
        });
      } else {
        await api.post('/menu/categories', {
          name: catName,
          description: catDesc,
          display_order: categories.length + 1
        });
      }
      setShowCatModal(false);
      setEditingCategory(null);
      setCatName('');
      setCatDesc('');
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to save category');
    }
  };

  const handleDeleteCategory = async (catId: number) => {
    if (!confirm('Are you sure you want to delete this category? (Category must be empty)')) return;
    try {
      await api.delete(`/menu/categories/${catId}`);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to delete category');
    }
  };

  // --- REORDER LOGIC ---
  const saveItemsOrder = async (updatedItems: MenuItem[]) => {
    setMenuItems(updatedItems);
    try {
      const payload = {
        items: updatedItems.map((item, idx) => ({ id: item.id, display_order: idx + 1 }))
      };
      await api.post('/menu/items/reorder', payload);
    } catch (err) {
      console.error('Failed to save menu items order', err);
    }
  };

  const moveItem = (index: number, direction: 'up' | 'down') => {
    const newItems = [...menuItems];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newItems.length) return;
    const temp = newItems[index];
    newItems[index] = newItems[targetIndex];
    newItems[targetIndex] = temp;
    saveItemsOrder(newItems);
  };

  const handleDropItem = (targetIdx: number) => {
    if (draggedItemIndex === null || draggedItemIndex === targetIdx) return;
    const newItems = [...menuItems];
    const [moved] = newItems.splice(draggedItemIndex, 1);
    newItems.splice(targetIdx, 0, moved);
    setDraggedItemIndex(null);
    saveItemsOrder(newItems);
  };

  const saveCategoriesOrder = async (updatedCats: Category[]) => {
    setCategories(updatedCats);
    try {
      const payload = {
        items: updatedCats.map((cat, idx) => ({ id: cat.id, display_order: idx + 1 }))
      };
      await api.post('/menu/categories/reorder', payload);
    } catch (err) {
      console.error('Failed to save categories order', err);
    }
  };

  const moveCategory = (index: number, direction: 'up' | 'down') => {
    const newCats = [...categories];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newCats.length) return;
    const temp = newCats[index];
    newCats[index] = newCats[targetIndex];
    newCats[targetIndex] = temp;
    saveCategoriesOrder(newCats);
  };

  const handleDropCategory = (targetIdx: number) => {
    if (draggedCategoryIndex === null || draggedCategoryIndex === targetIdx) return;
    const newCats = [...categories];
    const [moved] = newCats.splice(draggedCategoryIndex, 1);
    newCats.splice(targetIdx, 0, moved);
    setDraggedCategoryIndex(null);
    saveCategoriesOrder(newCats);
  };
  const [showItemModal, setShowItemModal] = useState(false);
  const [itemName, setItemName] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemImageUrl, setItemImageUrl] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [itemCategoryId, setItemCategoryId] = useState<number>(0);
  const [itemPrice, setItemPrice] = useState<number>(15);
  const [itemPrepTime, setItemPrepTime] = useState<number>(5);
  const [itemInvType, setItemInvType] = useState<InventoryType>('live');
  const [itemCgst, setItemCgst] = useState<number>(2.5);
  const [itemSgst, setItemSgst] = useState<number>(2.5);


  // Variants & Addons builder
  const [variantsList, setVariantsList] = useState<{ name: string; price_adjustment: number }[]>([]);
  const [addonsList, setAddonsList] = useState<{ name: string; price: number }[]>([]);

  const [varNameInput, setVarNameInput] = useState('');
  const [varPriceInput, setVarPriceInput] = useState(0);
  const [addonNameInput, setAddonNameInput] = useState('');
  const [addonPriceInput, setAddonPriceInput] = useState(5);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [catsRes, itemsRes] = await Promise.all([
        api.get('/menu/categories'),
        api.get('/menu/items')
      ]);
      setCategories(catsRes.data);
      setMenuItems(itemsRes.data);
      if (catsRes.data.length > 0) setItemCategoryId(catsRes.data[0].id);
    } catch (e) {
      console.error("Error fetching menu management data", e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/menu/categories', {
        name: catName,
        description: catDesc,
        display_order: categories.length + 1
      });
      setShowCatModal(false);
      setCatName('');
      setCatDesc('');
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create category');
    }
  };

  const handleAddVariant = () => {
    if (!varNameInput.trim()) return;
    setVariantsList([...variantsList, { name: varNameInput, price_adjustment: Number(varPriceInput) }]);
    setVarNameInput('');
    setVarPriceInput(0);
  };

  const handleAddAddon = () => {
    if (!addonNameInput.trim()) return;
    setAddonsList([...addonsList, { name: addonNameInput, price: Number(addonPriceInput) }]);
    setAddonNameInput('');
    setAddonPriceInput(5);
  };

  // Edit Item Modal State
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setIsUploadingImage(true);
    try {
      const res = await api.post('/menu/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setItemImageUrl(res.data.image_url);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to upload product image');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleOpenCreateItem = () => {
    setEditingItem(null);
    setItemName('');
    setItemDesc('');
    setItemImageUrl('');
    setItemPrice(15);
    setItemPrepTime(5);
    setItemInvType('live');
    setItemCgst(2.5);
    setItemSgst(2.5);
    setVariantsList([]);
    setAddonsList([]);
    if (categories.length > 0) setItemCategoryId(categories[0].id);
    setShowItemModal(true);
  };

  const handleOpenEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemDesc(item.description || '');
    setItemImageUrl(item.image_url || '');
    setItemCategoryId(item.category_id);
    setItemPrice(item.base_price);
    setItemPrepTime(item.prep_time_minutes);
    setItemInvType(item.inventory_type);
    setItemCgst(item.cgst_rate ?? 2.5);
    setItemSgst(item.sgst_rate ?? 2.5);
    setVariantsList(item.variants.map(v => ({ name: v.name, price_adjustment: v.price_adjustment })));
    setAddonsList(item.addons.map(a => ({ name: a.name, price: a.price })));
    setShowItemModal(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        category_id: itemCategoryId,
        name: itemName,
        description: itemDesc,
        image_url: itemImageUrl || null,
        base_price: Number(itemPrice),
        prep_time_minutes: Number(itemPrepTime),
        inventory_type: itemInvType,
        cgst_rate: Number(itemCgst),
        sgst_rate: Number(itemSgst),
        is_available: true,
        variants: variantsList,
        addons: addonsList
      };

      if (editingItem) {
        await api.put(`/menu/items/${editingItem.id}`, payload);
      } else {
        await api.post('/menu/items', payload);
      }

      setShowItemModal(false);
      setEditingItem(null);
      setItemName('');
      setItemDesc('');
      setItemImageUrl('');
      setVariantsList([]);
      setAddonsList([]);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to save menu item');
    }
  };

  const handleDeleteItem = async (id: number) => {
    if (!confirm('Are you sure you want to delete this menu item?')) return;
    try {
      await api.delete(`/menu/items/${id}`);
      fetchData();
    } catch (e: any) {
      alert(e.response?.data?.detail || 'Failed to delete item');
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Menu Management</h1>
          <p className="text-xs text-slate-500">Configure Categories, Items, Portion Variants and Add-ons</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowManageCatModal(true)}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl flex items-center gap-1.5 border border-slate-200 dark:border-slate-700"
          >
            <Edit2 className="w-3.5 h-3.5" /> Manage Categories ({categories.length})
          </button>
          <button
            onClick={handleOpenCreateCategoryModal}
            className="px-4 py-2 bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Category
          </button>
          <button
            onClick={() => setShowItemModal(true)}
            className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-brand-500/20"
          >
            <Plus className="w-4 h-4" /> Add Menu Item
          </button>
        </div>
      </div>

      {/* Items Table */}
      <div className="glass-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/50 dark:bg-slate-800/50 text-slate-400 text-[11px] font-extrabold uppercase border-b border-slate-200 dark:border-slate-800">
                <th className="p-4 w-12 text-center">Order</th>
                <th className="p-4">Item Name</th>
                <th className="p-4">Category</th>
                <th className="p-4">Base Price</th>
                <th className="p-4">Inventory Type</th>
                <th className="p-4">Prep Time</th>
                <th className="p-4">Variants / Addons</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-semibold">
              {menuItems.map((item, idx) => (
                <tr
                  key={item.id}
                  draggable
                  onDragStart={() => setDraggedItemIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropItem(idx)}
                  className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors cursor-grab active:cursor-grabbing ${
                    draggedItemIndex === idx ? 'opacity-40 bg-brand-50/50 dark:bg-brand-950/20' : ''
                  }`}
                >
                  <td className="p-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <GripVertical className="w-4 h-4 text-slate-400 hover:text-slate-600" />
                      <div className="flex flex-col">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(idx, 'up')}
                          className="text-slate-400 hover:text-brand-600 disabled:opacity-20 p-0.5"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === menuItems.length - 1}
                          onClick={() => moveItem(idx, 'down')}
                          className="text-slate-400 hover:text-brand-600 disabled:opacity-20 p-0.5"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      {item.image_url ? (
                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
                          <img src={getImageUrl(item.image_url)} alt={item.name} className="w-full h-full object-cover" />

                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center border border-slate-200 dark:border-slate-700 shrink-0 text-slate-400">
                          <Utensils className="w-4 h-4" />
                        </div>
                      )}
                      <div>
                        <div className="font-extrabold text-slate-900 dark:text-white">{item.name}</div>
                        <div className="text-[11px] text-slate-400 max-w-xs truncate">{item.description}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1 font-bold text-slate-800 dark:text-slate-200">
                      {item.category_name}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="font-extrabold text-brand-600 dark:text-brand-400">
                      ₹{item.base_price.toFixed(2)}
                    </div>
                    <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      Tax: {item.cgst_rate ?? 2.5}% CGST + {item.sgst_rate ?? 2.5}% SGST ({((item.cgst_rate ?? 2.5) + (item.sgst_rate ?? 2.5))}% Total)
                    </div>
                  </td>

                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                      item.inventory_type === 'live'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                        : 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                    }`}>
                      Type {item.inventory_type === 'live' ? '1: Live Prep' : '2: Prepared Stock'}
                    </span>
                  </td>
                  <td className="p-4 text-slate-500">{item.prep_time_minutes} mins</td>
                  <td className="p-4 text-slate-500 text-[11px]">
                    <div>Variants: {item.variants.length}</div>
                    <div>Addons: {item.addons.length}</div>
                  </td>
                  <td className="p-4 text-right flex justify-end gap-1">
                    <button
                      onClick={() => handleOpenEditModal(item)}
                      className="p-1.5 text-slate-400 hover:text-brand-600 transition-colors"
                      title="Edit Item & Variants"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                      title="Delete Item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category List & Quick Manage Modal */}
      <Modal
        isOpen={showManageCatModal}
        onClose={() => setShowManageCatModal(false)}
        title="Manage Categories"
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">View, edit or delete menu categories</p>
            <button
              onClick={() => {
                setShowManageCatModal(false);
                handleOpenCreateCategoryModal();
              }}
              className="px-3 py-1.5 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Category
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {categories.map((cat, idx) => {
              const itemCount = menuItems.filter(i => i.category_id === cat.id).length;
              return (
                <div
                  key={cat.id}
                  draggable
                  onDragStart={() => setDraggedCategoryIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropCategory(idx)}
                  className={`p-3 bg-white dark:bg-slate-900 flex items-center justify-between cursor-grab active:cursor-grabbing transition-colors ${
                    draggedCategoryIndex === idx ? 'opacity-40 bg-brand-50/50' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <GripVertical className="w-4 h-4 text-slate-400" />
                    <div className="flex flex-col">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveCategory(idx, 'up')}
                        className="text-slate-400 hover:text-brand-600 disabled:opacity-20 p-0.5"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === categories.length - 1}
                        onClick={() => moveCategory(idx, 'down')}
                        className="text-slate-400 hover:text-brand-600 disabled:opacity-20 p-0.5"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                    <div>
                      <div className="font-extrabold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{cat.name}</span>
                        <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] rounded-full">
                          {itemCount} items
                        </span>
                      </div>
                      {cat.description && (
                        <div className="text-[11px] text-slate-400">{cat.description}</div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setShowManageCatModal(false);
                        handleOpenEditCategoryModal(cat);
                      }}
                      className="p-1.5 text-slate-500 hover:text-brand-600 transition-colors"
                      title="Edit Category Name & Description"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="p-1.5 text-slate-500 hover:text-red-600 transition-colors"
                      title="Delete Category"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      {/* Category Create/Edit Modal */}
      <Modal
        isOpen={showCatModal}
        onClose={() => {
          setShowCatModal(false);
          setEditingCategory(null);
        }}
        title={editingCategory ? `Modify Category: ${editingCategory.name}` : "Create Menu Category"}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1">Category Name *</label>
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. Kerala Snacks"
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Description</label>
            <textarea
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Short category summary"
              className="w-full px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>

          <button type="submit" className="w-full py-3 bg-brand-500 text-white font-bold text-xs rounded-xl shadow-md">
            {editingCategory ? 'Update Category' : 'Save Category'}
          </button>
        </form>
      </Modal>

      {/* Menu Item Modal */}
      <Modal
        isOpen={showItemModal}
        onClose={() => setShowItemModal(false)}
        title={editingItem ? `Edit Menu Item: ${editingItem.name}` : "Create New Menu Item"}
        maxWidth="lg"
      >
        <form onSubmit={handleSaveItem} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Item Name *</label>
              <input
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Kattan Chai"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Category *</label>
              <select
                value={itemCategoryId}
                onChange={(e) => setItemCategoryId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Product Image</label>
            <div className="flex items-center gap-4">
              {itemImageUrl ? (
                <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                  <img src={getImageUrl(itemImageUrl)} alt="Product" className="w-full h-full object-cover" />

                  <button type="button" onClick={() => setItemImageUrl('')} className="absolute top-1 right-1 p-0.5 bg-red-500 text-white rounded-full">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center bg-slate-50 dark:bg-slate-800">
                  <ImageIcon className="w-6 h-6 text-slate-400" />
                </div>
              )}
              <div className="flex-1">
                <label className="cursor-pointer px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl flex items-center gap-2 justify-center transition-colors">
                  <Upload className="w-4 h-4" />
                  {isUploadingImage ? 'Uploading...' : 'Upload Image'}
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageFileUpload} disabled={isUploadingImage} />
                </label>
                <p className="text-[10px] text-slate-500 mt-1">Recommended: Square image, max 2MB (JPG, PNG, WEBP)</p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Description</label>
            <input
              type="text"
              value={itemDesc}
              onChange={(e) => setItemDesc(e.target.value)}
              placeholder="Authentic black tea brewed with herbs"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Base Price (₹) *</label>
              <input
                type="number"
                step="0.01"
                value={itemPrice}
                onChange={(e) => setItemPrice(Number(e.target.value))}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">CGST Rate (%) *</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="50"
                value={itemCgst}
                onChange={(e) => setItemCgst(Number(e.target.value))}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-emerald-600 dark:text-emerald-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">SGST Rate (%) *</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="50"
                value={itemSgst}
                onChange={(e) => setItemSgst(Number(e.target.value))}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-emerald-600 dark:text-emerald-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Inventory Type *</label>
              <select
                value={itemInvType}
                onChange={(e) => setItemInvType(e.target.value as InventoryType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
              >
                <option value="live">Type 1: Live Prep</option>
                <option value="stock">Type 2: Prepared Stock</option>
              </select>
            </div>
          </div>


          {/* Portion Variants Builder */}
          <div className="border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-4 space-y-3">
            <label className="block text-xs font-black text-brand-600 dark:text-brand-400 uppercase tracking-wider">Portion Variants (Optional)</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={varNameInput}
                onChange={(e) => setVarNameInput(e.target.value)}
                placeholder="Variant name (e.g. Flask)"
                className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-xs placeholder:text-slate-400 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
              <input
                type="number"
                value={varPriceInput}
                onChange={(e) => setVarPriceInput(Number(e.target.value))}
                placeholder="Price +/-"
                className="w-24 px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-xs placeholder:text-slate-400 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddVariant}
                className="px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs rounded-xl shadow-md transition-all active:scale-95"
              >
                Add
              </button>
            </div>

            {variantsList.map((v, i) => (
              <div key={i} className="text-xs bg-white dark:bg-slate-900/90 p-2.5 rounded-xl flex items-center justify-between gap-2 border border-slate-200 dark:border-slate-700 shadow-sm">
                <input
                  type="text"
                  value={v.name}
                  onChange={(e) => {
                    const updated = [...variantsList];
                    updated[i].name = e.target.value;
                    setVariantsList(updated);
                  }}
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                  placeholder="Variant Name"
                />
                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-slate-400 font-bold">₹</span>
                  <input
                    type="number"
                    value={v.price_adjustment}
                    onChange={(e) => {
                      const updated = [...variantsList];
                      updated[i].price_adjustment = Number(e.target.value);
                      setVariantsList(updated);
                    }}
                    className="w-20 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-right text-slate-900 dark:text-white"
                    placeholder="+/- Adj"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setVariantsList(variantsList.filter((_, idx) => idx !== i))}
                  className="text-red-500 hover:text-red-700 font-black px-1.5 py-1 text-sm hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                  title="Remove Variant"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          {/* Addons Builder */}
          <div className="border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-4 space-y-3">
            <label className="block text-xs font-black text-brand-600 dark:text-brand-400 uppercase tracking-wider">Add-ons (Optional)</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={addonNameInput}
                onChange={(e) => setAddonNameInput(e.target.value)}
                placeholder="Addon name (e.g. Extra Ginger)"
                className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-xs placeholder:text-slate-400 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
              <input
                type="number"
                value={addonPriceInput}
                onChange={(e) => setAddonPriceInput(Number(e.target.value))}
                placeholder="Price"
                className="w-24 px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-xs placeholder:text-slate-400 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddAddon}
                className="px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs rounded-xl shadow-md transition-all active:scale-95"
              >
                Add
              </button>
            </div>

            {addonsList.map((a, i) => (
              <div key={i} className="text-xs bg-white dark:bg-slate-900/90 p-2.5 rounded-xl flex items-center justify-between gap-2 border border-slate-200 dark:border-slate-700 shadow-sm">
                <input
                  type="text"
                  value={a.name}
                  onChange={(e) => {
                    const updated = [...addonsList];
                    updated[i].name = e.target.value;
                    setAddonsList(updated);
                  }}
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                  placeholder="Addon Name"
                />
                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-slate-400 font-bold">₹</span>
                  <input
                    type="number"
                    value={a.price}
                    onChange={(e) => {
                      const updated = [...addonsList];
                      updated[i].price = Number(e.target.value);
                      setAddonsList(updated);
                    }}
                    className="w-20 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-right text-slate-900 dark:text-white"
                    placeholder="Price"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setAddonsList(addonsList.filter((_, idx) => idx !== i))}
                  className="text-red-500 hover:text-red-700 font-black px-1.5 py-1 text-sm hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                  title="Remove Addon"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-sm rounded-xl shadow-lg shadow-brand-500/20 transition-all active:scale-95"
          >
            {editingItem ? 'Update Menu Item' : 'Create Menu Item'}
          </button>
        </form>
      </Modal>

    </div>
  );
};
