import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Share2, ShoppingBag } from 'lucide-react';
import { api, imageUrl, money } from '../api';
import '../styles.css';

const WHATSAPP_NUMBER = '919270121685';

function getDiscount(price, compareAtPrice) {
  const current = Number(price);
  const original = Number(compareAtPrice);
  if (!Number.isFinite(current) || !Number.isFinite(original) || current <= 0 || original <= current) return null;
  return Math.round(((original - current) / original) * 100);
}

export default function ProductDetailPage() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imageIndex, setImageIndex] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api(`/products/slug/${encodeURIComponent(slug)}`)
      .then(item => { if (active) { setProduct(item); setError(''); } })
      .catch(() => { if (active) setError('This product could not be found or is no longer available.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug]);

  const share = async () => {
    const url = window.location.href;
    const data = { title: product.name, text: `Check out ${product.name} on TRIMERGE`, url };
    try {
      if (navigator.share) await navigator.share(data);
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); window.alert('Product link copied!'); }
      else window.prompt('Copy this product link:', url);
    } catch (e) { if (e?.name !== 'AbortError') window.alert('Unable to share. Please copy the page URL.'); }
  };

  if (loading) return <main className="shared-product-state">Loading product…</main>;
  if (error || !product) return <main className="shared-product-state"><h2>Product unavailable</h2><p>{error}</p><Link className="btn btn-dark" to="/">Back to TRIMERGE</Link></main>;

  const image = product.images?.[imageIndex];
  const orderText = encodeURIComponent(`Hi TRIMERGE, I'm interested in ${product.name} (${money(product.price)}). Please share more details.`);
  const orderUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${orderText}`;

  return (
    <main className="shared-product-page">
      <header className="shared-product-header"><Link to="/" className="shared-back"><ArrowLeft size={17}/> Back to TRIMERGE</Link><span>TRIMERGE</span></header>
      <section className="shared-product-content">
        <div className="shared-product-gallery">
          {image ? <img src={imageUrl(image)} alt={product.name}/> : <div className="shared-product-no-image">TRIMERGE</div>}
          {product.images?.length > 1 && <div className="shared-product-thumbs">{product.images.map((src, i) => <button key={`${src}-${i}`} className={i === imageIndex ? 'active' : ''} onClick={() => setImageIndex(i)}><img src={imageUrl(src)} alt={`${product.name} ${i+1}`}/></button>)}</div>}
        </div>
        <div className="shared-product-info">
          <span className="eyebrow">{product.category}</span>
          <h1>{product.name}</h1>
          <div className="shared-product-pricing">
            <strong className="shared-product-price">{money(product.price)}</strong>
            {getDiscount(product.price, product.compareAtPrice) !== null && (
              <>
                <span className="shared-product-original-price">{money(product.compareAtPrice)}</span>
                <span className="shared-product-discount">{getDiscount(product.price, product.compareAtPrice)}% OFF</span>
              </>
            )}
          </div>
          <p className="shared-product-description">{product.description}</p>
          <div className="shared-product-specs"><span>Material<strong>{product.material || 'PLA'}</strong></span><span>Dimensions<strong>{product.dimensions || 'Made to fit'}</strong></span><span>Availability<strong>{product.madeToOrder ? 'Made to order' : `${product.stock ?? 0} in stock`}</strong></span></div>
          <div className="shared-product-actions"><a className="btn btn-dark" href={orderUrl} target="_blank" rel="noreferrer"><ShoppingBag size={17}/> Enquire / Order</a><button className="btn btn-outline" onClick={share}><Share2 size={17}/> Share product</button></div>
          <p className="shared-product-footnote">Designed with imagination. Made layer by layer.</p>
        </div>
      </section>
    </main>
  );
}
