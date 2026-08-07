import React, { useEffect, useState, useRef } from 'react';
import { Printer, CheckCircle2, Download } from 'lucide-react';
import { Modal } from './Modal';
import { Order, ShopSettings } from '../types';
import { api } from '../services/api';
import jsPDF from 'jspdf';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ isOpen, onClose, order }) => {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [shopSettings, setShopSettings] = useState<ShopSettings>({
    id: 1,
    shop_name: 'CHAYA KADA (CK)',
    tagline: 'Authentic Kerala Cafe & Eatery',
    address: 'Main Road, Mg Kavu, Thrissur, Kerala',
    phone: '+91 98765 43210',
    gstin: '32ABCDE1234F1Z5',
    cgst_percentage: 2.5,
    sgst_percentage: 2.5,
    tax_percentage: 5.0,
    footer_text: 'Thank you for visiting! Nandi / Visit Again',
    updated_at: ''
  });

  useEffect(() => {
    if (isOpen) {
      api.get('/shop-settings')
        .then(res => setShopSettings(res.data))
        .catch(err => console.error("Error loading shop settings for receipt", err));
    }
  }, [isOpen]);

  if (!order) return null;

  const isPaid = order.payment_status === 'paid';
  const rawMethod = order.payments && order.payments.length > 0
    ? order.payments[0].payment_method.toUpperCase()
    : 'COUNTER';

  const paymentMode = `${rawMethod} (${isPaid ? 'PAID' : 'UNPAID'})`;

  const handlePrint = () => {
    const printContent = receiptRef.current || document.getElementById('printable-receipt-content');
    if (!printContent) {
      window.print();
      return;
    }

    const printWindow = window.open('', '_blank', 'width=400,height=600');
    if (!printWindow) {
      window.print();
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt_${order.order_number}</title>
          <style>
            @page {
              size: 80mm auto;
              margin: 0;
            }
            body {
              margin: 0;
              padding: 8px;
              width: 80mm;
              font-family: 'Courier New', Courier, monospace;
              font-size: 11px;
              line-height: 1.2;
              color: #000000;
              background: #ffffff;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .font-bold { font-weight: bold; }
            .font-black { font-weight: 900; }
            .uppercase { text-transform: uppercase; }
            .flex { display: flex; }
            .justify-between { justify-content: space-between; }
            .items-start { align-items: flex-start; }
            .w-half { width: 50%; }
            .w-quarter { width: 25%; }
            .border-dashed { border-bottom: 1px dashed #000000; margin: 6px 0; }
            .border-solid { border-bottom: 1px solid #000000; margin: 4px 0; }
            .border-double { border-bottom: 2px solid #000000; margin: 4px 0; }
            .pl-3 { padding-left: 10px; }
            .text-sm { font-size: 13px; }
            .text-xs { font-size: 11px; }
            .text-xxs { font-size: 9px; }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
          <script>
            window.onload = function() {
              window.focus();
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Vectorized High-Precision Direct Native jsPDF Layout Generator
  const handleDownloadPdf = () => {
    try {
      setIsGeneratingPdf(true);

      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, 200] // 80mm thermal roll format
      });

      const pageWidth = 80;
      const leftMargin = 5;
      const rightMargin = 75;
      const contentWidth = 70;
      let y = 8;

      doc.setFont('courier', 'bold');
      
      // Title Header
      doc.setFontSize(13);
      doc.text(shopSettings.shop_name.toUpperCase(), pageWidth / 2, y, { align: 'center' });
      y += 4.5;

      doc.setFontSize(9);
      doc.setFont('courier', 'normal');
      if (shopSettings.tagline) {
        doc.text(shopSettings.tagline, pageWidth / 2, y, { align: 'center' });
        y += 4;
      }
      if (shopSettings.address) {
        const splitAddr = doc.splitTextToSize(shopSettings.address, contentWidth);
        doc.text(splitAddr, pageWidth / 2, y, { align: 'center' });
        y += (splitAddr.length * 3.5);
      }
      if (shopSettings.phone) {
        doc.text(`Ph: ${shopSettings.phone}`, pageWidth / 2, y, { align: 'center' });
        y += 4;
      }
      if (shopSettings.gstin) {
        doc.setFont('courier', 'bold');
        doc.text(`GSTIN: ${shopSettings.gstin}`, pageWidth / 2, y, { align: 'center' });
        y += 4;
      }

      // Dashed Line Helper
      const drawDashedLine = (currentY: number) => {
        doc.setLineWidth(0.2);
        doc.setLineDashPattern([1, 1], 0);
        doc.line(leftMargin, currentY, rightMargin, currentY);
        doc.setLineDashPattern([], 0); // reset
      };

      const drawSolidLine = (currentY: number) => {
        doc.setLineWidth(0.3);
        doc.line(leftMargin, currentY, rightMargin, currentY);
      };

      drawDashedLine(y);
      y += 4;

      doc.setFontSize(10);
      doc.setFont('courier', 'bold');
      doc.text('TAX INVOICE', pageWidth / 2, y, { align: 'center' });
      y += 3.5;

      drawDashedLine(y);
      y += 4;

      // Metadata
      doc.setFontSize(9);
      doc.setFont('courier', 'normal');
      
      doc.text('Bill No:', leftMargin, y);
      doc.setFont('courier', 'bold');
      doc.text(order.order_number, rightMargin, y, { align: 'right' });
      y += 4;

      doc.setFont('courier', 'normal');
      doc.text('Date & Time:', leftMargin, y);
      doc.text(new Date(order.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }), rightMargin, y, { align: 'right' });
      y += 4;

      doc.text('Order Type:', leftMargin, y);
      doc.setFont('courier', 'bold');
      doc.text(order.order_type.replace('_', ' ').toUpperCase(), rightMargin, y, { align: 'right' });
      y += 4;

      if (order.table_number) {
        doc.setFont('courier', 'normal');
        doc.text('Table Number:', leftMargin, y);
        doc.setFont('courier', 'bold');
        doc.text(`TABLE #${order.table_number}`, rightMargin, y, { align: 'right' });
        y += 4;
      }

      if (order.customer_name) {
        doc.setFont('courier', 'normal');
        doc.text('Customer Name:', leftMargin, y);
        doc.setFont('courier', 'bold');
        doc.text(order.customer_name, rightMargin, y, { align: 'right' });
        y += 4;
      }

      if (order.customer_phone) {
        doc.setFont('courier', 'normal');
        doc.text('Customer Phone:', leftMargin, y);
        doc.setFont('courier', 'bold');
        doc.text(order.customer_phone, rightMargin, y, { align: 'right' });
        y += 4;
      }

      doc.setFont('courier', 'normal');
      doc.text('Payment Method:', leftMargin, y);
      doc.setFont('courier', 'bold');
      doc.text(paymentMode, rightMargin, y, { align: 'right' });
      y += 4;

      drawSolidLine(y);
      y += 3.5;

      // Items Column Header
      doc.setFontSize(9);
      doc.setFont('courier', 'bold');
      doc.text('Item Qty', leftMargin, y);
      doc.text('Price', 52, y, { align: 'right' });
      doc.text('Amount', rightMargin, y, { align: 'right' });
      y += 3.5;

      drawSolidLine(y);
      y += 4;

      // Itemised rows
      order.items.forEach((item) => {
        doc.setFont('courier', 'bold');
        const itemTitle = `${item.quantity}x ${item.item_name}${item.variant_name ? ` (${item.variant_name})` : ''}`;
        const splitTitle = doc.splitTextToSize(itemTitle, 38);

        doc.text(splitTitle, leftMargin, y);
        doc.text(`Rs.${item.unit_price.toFixed(2)}`, 52, y, { align: 'right' });
        doc.text(`Rs.${item.subtotal.toFixed(2)}`, rightMargin, y, { align: 'right' });
        
        y += (Math.max(splitTitle.length, 1) * 3.8);

        if (item.addons && item.addons.length > 0) {
          doc.setFont('courier', 'normal');
          doc.setFontSize(8);
          item.addons.forEach((a) => {
            doc.text(` + ${a.addon_name}`, leftMargin + 3, y);
            doc.text(`Rs.${a.price.toFixed(2)}`, rightMargin, y, { align: 'right' });
            y += 3.5;
          });
          doc.setFontSize(9);
        }
      });

      drawDashedLine(y);
      y += 4;

      // Financial Breakdown
      doc.setFont('courier', 'normal');
      const totalItemsQty = order.items.reduce((s, i) => s + i.quantity, 0);
      doc.text(`Subtotal (${totalItemsQty} items):`, leftMargin, y);
      doc.text(`Rs.${order.total_amount.toFixed(2)}`, rightMargin, y, { align: 'right' });
      y += 4;

      if (order.discount_amount > 0) {
        doc.text(`Discount (${order.coupon_code || 'POS'}):`, leftMargin, y);
        doc.text(`-Rs.${order.discount_amount.toFixed(2)}`, rightMargin, y, { align: 'right' });
        y += 4;
      }

      const halfTax = order.tax_amount / 2;

      doc.text(`CGST (Itemized):`, leftMargin, y);
      doc.text(`Rs.${halfTax.toFixed(2)}`, rightMargin, y, { align: 'right' });
      y += 4;

      doc.text(`SGST (Itemized):`, leftMargin, y);
      doc.text(`Rs.${halfTax.toFixed(2)}`, rightMargin, y, { align: 'right' });
      y += 4;


      drawSolidLine(y);
      y += 4;

      // Grand Total
      doc.setFontSize(11);
      doc.setFont('courier', 'bold');
      doc.text('NET PAYABLE:', leftMargin, y);
      doc.text(`Rs.${order.final_amount.toFixed(2)}`, rightMargin, y, { align: 'right' });
      y += 5;

      drawDashedLine(y);
      y += 4;

      // Footer
      doc.setFontSize(8.5);
      doc.setFont('courier', 'normal');
      const footerMsg = shopSettings.footer_text || 'Thank you for visiting! Visit Again.';
      doc.text(footerMsg, pageWidth / 2, y, { align: 'center' });
      y += 3.5;
      doc.text('*** GST Included • CK RMS POS System ***', pageWidth / 2, y, { align: 'center' });

      // Save exact height PDF
      doc.save(`Receipt_${order.order_number}.pdf`);
    } catch (e) {
      console.error("Error generating native PDF receipt", e);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Tax Invoice & Thermal Bill Receipt" maxWidth="md">
      <div className="space-y-4">
        
        {/* Action Header Ribbon */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-emerald-50 dark:bg-emerald-950/40 p-3 rounded-xl border border-emerald-200 dark:border-emerald-900/50 gap-2">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>Order #{order.order_number} Processed</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {isGeneratingPdf ? 'Generating PDF...' : 'Download PDF'}
            </button>

            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-md transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" /> Print Thermal Bill
            </button>
          </div>
        </div>

        {/* Outer Receipt Container */}
        <div className="p-4 bg-slate-100 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800">
          
          {/* Printable HTML DOM */}
          <div
            ref={receiptRef}
            id="printable-receipt-content"
            className="bg-white text-black p-4 rounded-xl border border-slate-300 font-mono text-xs max-w-[80mm] mx-auto space-y-1.5 shadow-sm"
          >
            {/* Store Header */}
            <div className="text-center">
              <div className="font-black text-base uppercase tracking-widest leading-tight text-black">{shopSettings.shop_name}</div>
              {shopSettings.tagline && <div className="text-[11px] font-bold text-black mt-0.5">{shopSettings.tagline}</div>}
              {shopSettings.address && <div className="text-[10px] text-black font-medium leading-tight mt-0.5">{shopSettings.address}</div>}
              {shopSettings.phone && <div className="text-[10px] text-black font-bold">Ph: {shopSettings.phone}</div>}
              {shopSettings.gstin && <div className="text-[11px] font-black tracking-wider text-black mt-1">GSTIN: {shopSettings.gstin}</div>}
              <div className="border-b border-dashed border-black my-2"></div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-black">TAX INVOICE</div>
              <div className="border-b border-dashed border-black my-2"></div>
            </div>

            {/* Bill Metadata Grid */}
            <div className="text-[11px] space-y-0.5 font-bold text-black">
              <div className="flex justify-between">
                <span>Bill No:</span>
                <span className="font-black">{order.order_number}</span>
              </div>
              <div className="flex justify-between">
                <span>Date & Time:</span>
                <span>{new Date(order.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
              </div>
              <div className="flex justify-between">
                <span>Order Type:</span>
                <span className="uppercase font-black">{order.order_type.replace('_', ' ')}</span>
              </div>
              {order.table_number && (
                <div className="flex justify-between">
                  <span>Table Number:</span>
                  <span className="font-black">TABLE #{order.table_number}</span>
                </div>
              )}
              {order.customer_name && (
                <div className="flex justify-between">
                  <span>Customer Name:</span>
                  <span className="font-black">{order.customer_name}</span>
                </div>
              )}
              {order.customer_phone && (
                <div className="flex justify-between">
                  <span>Customer Phone:</span>
                  <span className="font-black">{order.customer_phone}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Payment Method:</span>
                <span className="uppercase font-black">{paymentMode}</span>
              </div>
            </div>

            <div className="border-b border-black border-solid my-1.5"></div>

            {/* Items Table Column Labels */}
            <div className="flex justify-between font-black text-[11px] uppercase pb-0.5 text-black">
              <span className="w-1/2 text-left">Item Qty</span>
              <span className="w-1/4 text-right">Price</span>
              <span className="w-1/4 text-right">Amount</span>
            </div>
            
            <div className="border-b border-black border-solid mb-1.5"></div>

            {/* Itemised Rows */}
            <div className="space-y-1 text-[11px] font-bold text-black">
              {order.items.map((item, idx) => {
                const itemUnitPrice = item.unit_price;
                return (
                  <div key={idx} className="space-y-0.5">
                    <div className="flex justify-between items-start">
                      <div className="w-1/2 break-words leading-tight text-left">
                        {item.quantity}x {item.item_name} {item.variant_name ? `(${item.variant_name})` : ''}
                      </div>
                      <div className="w-1/4 text-right">₹{itemUnitPrice.toFixed(2)}</div>
                      <div className="w-1/4 text-right font-black">₹{item.subtotal.toFixed(2)}</div>
                    </div>
                    {item.addons && item.addons.map((a, ai) => (
                      <div key={ai} className="flex justify-between pl-3 text-[10px] font-normal text-black">
                        <span className="w-3/4 text-left">+ {a.addon_name}</span>
                        <span className="w-1/4 text-right">₹{a.price.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>

            <div className="border-b border-dashed border-black my-2"></div>

            {/* Bill Summary Calculations */}
            <div className="text-[11px] space-y-1 font-bold text-black">
              <div className="flex justify-between">
                <span>Subtotal ({order.items.reduce((s, i) => s + i.quantity, 0)} items):</span>
                <span>₹{order.total_amount.toFixed(2)}</span>
              </div>

              {order.discount_amount > 0 && (
                <div className="flex justify-between font-black">
                  <span>Discount ({order.coupon_code || 'POS'}):</span>
                  <span>-₹{order.discount_amount.toFixed(2)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>CGST (Itemized):</span>
                <span>₹{(order.tax_amount / 2).toFixed(2)}</span>
              </div>

              <div className="flex justify-between">
                <span>SGST (Itemized):</span>
                <span>₹{(order.tax_amount / 2).toFixed(2)}</span>
              </div>

            </div>

            <div className="border-b-2 border-black border-solid my-2"></div>

            {/* Grand Total Row */}
            <div className="flex justify-between text-sm font-black tracking-tight py-0.5 text-black">
              <span>NET PAYABLE:</span>
              <span>₹{order.final_amount.toFixed(2)}</span>
            </div>

            {/* Receipt Claim Code Section */}
            {order.claim_code && (
              <>
                <div className="border-b border-dashed border-black my-2"></div>
                <div className="text-center space-y-0.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-black">RECEIPT CLAIM CODE</div>
                  <div className="text-sm font-black tracking-widest text-black border border-black p-1 inline-block rounded">
                    {order.claim_code}
                  </div>
                  <div className="text-[9px] font-medium text-black">
                    Claim within 24h in CK App for Loyalty Points & Streaks!
                  </div>
                </div>
              </>
            )}

            <div className="border-b border-dashed border-black my-2"></div>

            {/* Footer Notice */}
            <div className="text-center text-[10px] space-y-0.5 pt-1 font-bold text-black">
              <div>{shopSettings.footer_text || 'Thank you for visiting! Visit Again.'}</div>
              <div className="text-[9px] font-normal text-black">*** GST Included • CK RMS POS System ***</div>
            </div>

          </div>
        </div>

      </div>
    </Modal>
  );
};
