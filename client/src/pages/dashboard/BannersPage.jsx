import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Pencil, Trash2, Eye, EyeOff, Upload, X } from 'lucide-react';
import { api } from '../../api';
import '../../dashboard.css';

const emptyForm = { eyebrow: '', title: '', description: '', note: '', buttonText: 'Explore the collection', buttonLink: '#shop', image: '', imagePublicId: '', mobileImage: '', mobileImagePublicId: '', active: true, sortOrder: 0 };

export default function BannersPage() {
  const [banners, setBanners] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [desktopFile, setDesktopFile] = useState(null);
  const [mobileFile, setMobileFile] = useState(null);
  const [desktopPreview, setDesktopPreview] = useState('');
  const [mobilePreview, setMobilePreview] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const desktopInput = useRef(null);
  const mobileInput = useRef(null);

  async function loadBanners() {
    setLoading(true);
    try { setBanners(await api('/banners/admin/all')); }
    catch (error) { setMessage(error.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadBanners(); }, []);

  function resetForm() {
    setForm(emptyForm); setEditingId(null); setDesktopFile(null); setMobileFile(null);
    setDesktopPreview(''); setMobilePreview('');
    if (desktopInput.current) desktopInput.current.value = '';
    if (mobileInput.current) mobileInput.current.value = '';
  }
  function editBanner(banner) {
    setForm({ ...emptyForm, ...banner }); setEditingId(banner._id);
    setDesktopFile(null); setMobileFile(null); setDesktopPreview(banner.image || ''); setMobilePreview(banner.mobileImage || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function chooseFile(file, type) {
    if (!file) return;
    if (type === 'desktop') { setDesktopFile(file); setDesktopPreview(URL.createObjectURL(file)); }
    else { setMobileFile(file); setMobilePreview(URL.createObjectURL(file)); }
  }
  async function saveBanner(event) {
    event.preventDefault();
    if (!form.title.trim()) return setMessage('Please enter a banner heading.');
    if (!form.image && !desktopFile) return setMessage('Please upload a desktop banner image.');
    setSaving(true); setMessage('');
    try {
      let uploaded = {};
      if (desktopFile || mobileFile) {
        const data = new FormData();
        if (desktopFile) data.append('image', desktopFile);
        if (mobileFile) data.append('mobileImage', mobileFile);
        // An image is mandatory for new banners; edits may upload only a mobile image.
        if (!desktopFile && !form.image) throw new Error('Please select a desktop banner image.');
        if (!desktopFile && mobileFile) {
          // Keep the current desktop image while updating the mobile version.
          const mobileData = new FormData(); mobileData.append('image', mobileFile);
          const result = await api('/banners/upload', { method: 'POST', body: mobileData });
          uploaded = { mobileImage: result.image, mobileImagePublicId: result.imagePublicId };
        } else {
          const result = await api('/banners/upload', { method: 'POST', body: data });
          uploaded = { image: result.image, imagePublicId: result.imagePublicId };
          if (mobileFile) uploaded = { ...uploaded, mobileImage: result.mobileImage, mobileImagePublicId: result.mobileImagePublicId }; 
        }
      }
      const payload = { ...form, ...uploaded, sortOrder: Number(form.sortOrder) || 0 };
      if (editingId) await api(`/banners/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await api('/banners', { method: 'POST', body: JSON.stringify(payload) });
      setMessage(editingId ? 'Banner updated successfully.' : 'Banner added successfully.');
      resetForm(); await loadBanners();
    } catch (error) { setMessage(error.message); }
    finally { setSaving(false); }
  }
  async function toggleActive(banner) {
    try { await api(`/banners/${banner._id}`, { method: 'PUT', body: JSON.stringify({ active: !banner.active }) }); await loadBanners(); }
    catch (error) { setMessage(error.message); }
  }
  async function deleteBanner(banner) {
    if (!window.confirm(`Delete “${banner.title}”? This will also remove its uploaded banner images.`)) return;
    try { await api(`/banners/${banner._id}`, { method: 'DELETE' }); if (editingId === banner._id) resetForm(); setMessage('Banner deleted.'); await loadBanners(); }
    catch (error) { setMessage(error.message); }
  }
  const field = (label, key, props = {}) => <label className="tr-banner-field">{label}<input {...props} value={form[key] ?? ''} onChange={e => setForm(current => ({ ...current, [key]: e.target.value }))} /></label>;

  return <section>
    <div className="tr-page-heading"><div><span>STOREFRONT</span><h1>Hero banners</h1><p>Manage the images and messages displayed in your homepage carousel.</p></div></div>
    {message && <div className="tr-banner-message">{message}<button type="button" onClick={() => setMessage('')}><X size={14}/></button></div>}
    <form className="tr-panel tr-banner-form" onSubmit={saveBanner}>
      <div className="tr-panel-head"><div><span>{editingId ? 'UPDATE EXISTING' : 'CREATE NEW'}</span><h2>{editingId ? 'Edit banner' : 'Add a banner'}</h2></div></div>
      <div className="tr-banner-upload-grid">
        <div><label className="tr-banner-label">Desktop banner image *</label><button type="button" className="tr-banner-drop" onClick={() => desktopInput.current?.click()}>{desktopPreview ? <img src={desktopPreview} alt="Desktop banner preview"/> : <><ImagePlus size={25}/><b>Choose desktop image</b><small>JPG, PNG or WEBP · Max 8 MB</small></>}</button><input ref={desktopInput} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e => chooseFile(e.target.files?.[0], 'desktop')}/></div>
        <div><label className="tr-banner-label">Mobile image (optional)</label><button type="button" className="tr-banner-drop tr-banner-mobile-drop" onClick={() => mobileInput.current?.click()}>{mobilePreview ? <img src={mobilePreview} alt="Mobile banner preview"/> : <><ImagePlus size={25}/><b>Choose mobile image</b><small>Optional portrait / mobile crop</small></>}</button><input ref={mobileInput} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e => chooseFile(e.target.files?.[0], 'mobile')}/></div>
      </div>
      <div className="tr-banner-fields">
        {field('Eyebrow / small label', 'eyebrow', { placeholder: 'NEW FROM TRIMERGE' })}
        {field('Main heading *', 'title', { placeholder: 'Made to stand out.' })}
        <label className="tr-banner-field tr-banner-wide">Description<textarea rows="3" maxLength="300" value={form.description} onChange={e => setForm(v => ({ ...v, description: e.target.value }))} placeholder="A short description for this banner"/></label>
        {field('Small bottom note', 'note', { placeholder: 'NEW PRODUCT COLLECTION' })}
        {field('Button text', 'buttonText', { placeholder: 'Explore the collection' })}
        {field('Button link', 'buttonLink', { placeholder: '#shop or /product/...' })}
        {field('Display order', 'sortOrder', { type: 'number', min: 0 })}
        <label className="tr-banner-check"><input type="checkbox" checked={!!form.active} onChange={e => setForm(v => ({ ...v, active: e.target.checked }))}/> Show this banner on the website</label>
      </div>
      <div className="tr-banner-actions"><button className="tr-primary" disabled={saving}>{saving ? 'Saving…' : <><Upload size={15}/> {editingId ? 'Save changes' : 'Add banner'}</>}</button>{editingId && <button type="button" className="tr-secondary" onClick={resetForm}>Cancel edit</button>}</div>
    </form>
    <div className="tr-panel"><div className="tr-panel-head"><div><span>HOMEPAGE CAROUSEL</span><h2>Your banners <small className="tr-banner-count">{banners.length}</small></h2></div></div>
      {loading ? <div className="tr-empty">Loading banners…</div> : !banners.length ? <div className="tr-empty">No banners yet. Add your first homepage banner above.</div> : <div className="tr-banner-list">{banners.map(banner => <article className="tr-banner-item" key={banner._id}><img src={banner.image} alt={banner.title}/><div className="tr-banner-item-info"><span>{banner.active ? 'ACTIVE' : 'HIDDEN'} · ORDER {banner.sortOrder}</span><h3>{banner.title}</h3><p>{banner.description || 'No description added'}</p></div><div className="tr-banner-item-actions"><button type="button" title={banner.active ? 'Hide banner' : 'Show banner'} onClick={() => toggleActive(banner)}>{banner.active ? <EyeOff size={17}/> : <Eye size={17}/>}</button><button type="button" title="Edit banner" onClick={() => editBanner(banner)}><Pencil size={17}/></button><button type="button" title="Delete banner" className="tr-banner-delete" onClick={() => deleteBanner(banner)}><Trash2 size={17}/></button></div></article>)}</div>}
    </div>
  </section>;
}
