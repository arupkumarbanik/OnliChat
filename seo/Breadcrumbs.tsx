import React from 'react';
import { useRouter } from '../../router/router';
import { BreadcrumbItem } from './seoData';

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items, className = '' }) => {
  const { navigate } = useRouter();

  if (!items || items.length <= 1) return null;

  return (
    <nav aria-label="Breadcrumb" className={`pub-breadcrumbs ${className}`}>
      <ol
        itemScope
        itemType="https://schema.org/BreadcrumbList"
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '6px',
          padding: '0',
          margin: '0 0 16px 0',
          listStyle: 'none',
          fontSize: '13px',
          color: '#6b7280',
        }}
      >
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li
              key={index}
              itemProp="itemListElement"
              itemScope
              itemType="https://schema.org/ListItem"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              {item.href && !isLast ? (
                <a
                  href={item.href}
                  itemProp="item"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.href!);
                  }}
                  style={{
                    color: '#6b7280',
                    textDecoration: 'none',
                    transition: 'color 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#ea580c')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#6b7280')}
                >
                  <span itemProp="name">{item.label}</span>
                </a>
              ) : (
                <span
                  itemProp="name"
                  style={{
                    color: '#1f2937',
                    fontWeight: 600,
                  }}
                >
                  {item.label}
                </span>
              )}
              <meta itemProp="position" content={String(index + 1)} />

              {!isLast && (
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#9ca3af"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
export default Breadcrumbs;
