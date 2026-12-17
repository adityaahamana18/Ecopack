import { useEffect, useState } from 'react';
import { Boxes, CupSoda, PackageOpen, ShoppingBag, SquareDashedBottomCode } from 'lucide-react';

const categoryVisuals = {
  'Food Boxes': { icon: Boxes, tone: 'visual-sage' },
  'Cups & Containers': { icon: CupSoda, tone: 'visual-sand' },
  Bowls: { icon: CupSoda, tone: 'visual-clay' },
  'Paper Bags': { icon: ShoppingBag, tone: 'visual-sand' },
  'Wrapping Paper': { icon: SquareDashedBottomCode, tone: 'visual-mint' },
  Trays: { icon: PackageOpen, tone: 'visual-sage' },
};

function ProductVisual({ product, className = '' }) {
  const [imageFailed, setImageFailed] = useState(false);
  const visual = categoryVisuals[product.category] || { icon: PackageOpen, tone: 'visual-sage' };
  const Icon = visual.icon;

  useEffect(() => {
    setImageFailed(false);
  }, [product.image]);

  return (
    <div className={`product-visual ${visual.tone} ${className}`} aria-hidden="true">
      {product.image && !imageFailed ? (
        <img
          src={product.image}
          alt=""
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <>
          <span className="product-visual-orbit" />
          <Icon className="product-visual-icon" size={53} strokeWidth={1.25} />
        </>
      )}
      {product.isDemoData && <span className="product-demo-badge">Demo listing</span>}
    </div>
  );
}

export default ProductVisual;
