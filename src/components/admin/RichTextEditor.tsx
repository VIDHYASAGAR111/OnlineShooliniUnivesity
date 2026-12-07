import { useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Baseline,
  Bold,
  ChevronDown,
  Code2,
  Eye,
  FileText,
  HelpCircle,
  Highlighter,
  Image as ImageIcon,
  Indent,
  Italic,
  Link2,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Outdent,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Table,
  Underline,
  Undo2,
  Unlink,
  X,
} from 'lucide-react';
import { extractHtmlPlainText, sanitizeBlogHtml } from '../../utils/htmlSanitizer';

interface RichTextEditorProps {
  valueHtml: string;
  onChange: (nextHtml: string) => void;
  onRequestInsertImage: (insertCallback: (url: string, alt: string) => void) => void;
  onRequestFaqBlock?: () => void;
  onRequestPreview?: () => void;
}

const TEXT_COLORS = ['#111827', '#1B3C87', '#DC2626', '#047857', '#B45309', '#4B5563'];
const HIGHLIGHT_COLORS = ['transparent', '#FEF08A', '#FCE7F3', '#DBEAFE', '#DCFCE7', '#F3F4F6'];

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeText(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildLeadFormBlockHtml(opts: {
  headline: string;
  subtext: string;
  buttonText: string;
}): string {
  const headline = opts.headline.trim() || 'Get Free Counseling';
  const subtext = opts.subtext.trim();
  const buttonText = opts.buttonText.trim() || 'Apply Now';

  const subtextSpan = subtext
    ? `<span data-lead-part="subtext">${escapeText(subtext)}</span>`
    : '';

  return `<div data-cms-block="lead-form" data-headline="${escapeAttr(headline)}" data-subtext="${escapeAttr(subtext)}" data-button-text="${escapeAttr(buttonText)}" contenteditable="false"><span data-lead-part="circle"></span><span data-lead-part="title">${escapeText(headline)}</span>${subtextSpan}<span data-lead-part="grid"><span data-lead-part="field">Your Name *</span><span data-lead-part="field">Phone Number *</span><span data-lead-part="field">Email Address *</span><span data-lead-part="select">Select Course *</span></span><span data-lead-part="btn">${escapeText(buttonText)}</span></div><p><br></p>`;
}

export function RichTextEditor({
  valueHtml,
  onChange,
  onRequestInsertImage,
  onRequestFaqBlock,
  onRequestPreview,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const editingLeadBlockRef = useRef<HTMLElement | null>(null);
  const headlineInputRef = useRef<HTMLInputElement | null>(null);

  const [sourceMode, setSourceMode] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [colorPickerOpen, setColorPickerOpen] = useState<'text' | 'bg' | null>(null);

  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkText, setLinkText] = useState('');

  // Insert Lead Capture Form Modal (Screenshot 1)
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [leadHeadline, setLeadHeadline] = useState('');
  const [leadSubtext, setLeadSubtext] = useState('');
  const [leadButtonText, setLeadButtonText] = useState('');
  const [isEditingLeadBlock, setIsEditingLeadBlock] = useState(false);

  const wordCount = useMemo(() => {
    const plain = extractHtmlPlainText(valueHtml);
    return plain ? plain.split(/\s+/).filter(Boolean).length : 0;
  }, [valueHtml]);

  // Close dropdown menus when clicking outside the editor
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setColorPickerOpen(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Sync external HTML updates into contentEditable only when content differs materially
  useEffect(() => {
    if (sourceMode) return;
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== valueHtml && document.activeElement !== el) {
      el.innerHTML = valueHtml || '<p><br></p>';
    }
  }, [valueHtml, sourceMode]);

  useEffect(() => {
    if (leadModalOpen) {
      window.setTimeout(() => {
        headlineInputRef.current?.focus();
      }, 20);
    }
  }, [leadModalOpen]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const cleaned = sanitizeBlogHtml(el.innerHTML);
    onChange(cleaned);
  };

  const saveCurrentSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current) {
      const range = sel.getRangeAt(0);
      if (editorRef.current.contains(range.commonAncestorContainer)) {
        savedRangeRef.current = range.cloneRange();
        return;
      }
    }
    savedRangeRef.current = null;
  };

  const restoreSavedSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
      savedRangeRef.current = null;
    } else if (sel) {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    }
  };

  const exec = (cmd: string, val?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
    emitChange();
  };

  const insertHtmlSnippet = (snippet: string, useSavedRange = false) => {
    if (useSavedRange) {
      restoreSavedSelection();
    } else {
      editorRef.current?.focus();
    }
    const ok = document.execCommand('insertHTML', false, snippet);
    if (!ok && editorRef.current) {
      editorRef.current.innerHTML += snippet;
    }
    emitChange();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const htmlData = e.clipboardData.getData('text/html');
    const textData = e.clipboardData.getData('text/plain');
    if (htmlData) {
      const sanitized = DOMPurify.sanitize(sanitizeBlogHtml(htmlData), {
        ALLOW_UNKNOWN_PROTOCOLS: false,
      });
      insertHtmlSnippet(sanitized);
    } else if (textData) {
      const escaped = textData
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n{2,}/g, '</p><p>')
        .replace(/\n/g, '<br/>');
      insertHtmlSnippet(`<p>${escaped}</p>`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey && e.key === '0') {
      e.preventDefault();
      setHelpOpen((h) => !h);
    }
  };

  const handleEditorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const leadBlock = target?.closest("[data-cms-block='lead-form']") as HTMLElement | null;
    if (leadBlock && editorRef.current?.contains(leadBlock)) {
      e.preventDefault();
      editingLeadBlockRef.current = leadBlock;
      setIsEditingLeadBlock(true);
      setLeadHeadline(leadBlock.getAttribute('data-headline') || '');
      setLeadSubtext(leadBlock.getAttribute('data-subtext') || '');
      setLeadButtonText(leadBlock.getAttribute('data-button-text') || 'Apply Now');
      setLeadModalOpen(true);
    }
  };

  const insertBlockHtmlAtSelection = (snippet: string) => {
    const el = editorRef.current;
    if (!el) return;

    if (sourceMode) {
      onChange(sanitizeBlogHtml(`${valueHtml || ''}\n${snippet}`));
      return;
    }

    const temp = document.createElement('div');
    temp.innerHTML = snippet;
    const nodes = Array.from(temp.childNodes);
    if (nodes.length === 0) return;

    const range = savedRangeRef.current;
    let anchorChild: ChildNode | null = null;
    if (range && el.contains(range.startContainer)) {
      let curr: Node | null = range.startContainer;
      while (curr && curr.parentNode !== el) {
        curr = curr.parentNode;
      }
      if (curr && curr.parentNode === el) {
        anchorChild = curr as ChildNode;
      }
    }
    savedRangeRef.current = null;

    const isPlaceholderPara =
      el.childNodes.length === 1 &&
      el.firstChild instanceof HTMLElement &&
      el.firstChild.tagName === 'P' &&
      !el.firstChild.textContent?.trim() &&
      !el.firstChild.querySelector('img,table,[data-cms-block]');

    if (isPlaceholderPara) {
      el.innerHTML = '';
      nodes.forEach((n) => el.appendChild(n));
    } else if (anchorChild) {
      const isEmptyAnchor =
        anchorChild instanceof HTMLElement &&
        anchorChild.tagName === 'P' &&
        !anchorChild.textContent?.trim() &&
        !anchorChild.querySelector('img,table,[data-cms-block]');

      const refNode = anchorChild.nextSibling;
      nodes.forEach((n) => {
        el.insertBefore(n, refNode);
      });
      if (isEmptyAnchor) {
        anchorChild.remove();
      }
    } else {
      nodes.forEach((n) => el.appendChild(n));
    }

    // Place caret inside trailing paragraph if present
    const lastInserted = nodes[nodes.length - 1];
    el.focus();
    const sel = window.getSelection();
    if (sel && lastInserted) {
      const nextRange = document.createRange();
      nextRange.selectNodeContents(lastInserted);
      nextRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(nextRange);
    }

    emitChange();
  };

  const handleInsertTable = (rows = 2) => {
    const bodyRows = Array.from({ length: rows })
      .map(
        (_, i) =>
          `<tr><td>Parameter ${i + 1}</td><td>Shoolini University Online</td><td>UGC-Entitled</td></tr>`
      )
      .join('');
    insertHtmlSnippet(
      `<table><thead><tr><th>Feature</th><th>Shoolini Online</th><th>Details</th></tr></thead><tbody>${bodyRows}</tbody></table><p><br></p>`
    );
  };

  const openLeadFormModal = () => {
    saveCurrentSelection();
    editingLeadBlockRef.current = null;
    setIsEditingLeadBlock(false);
    setLeadHeadline('');
    setLeadSubtext('');
    setLeadButtonText('');
    setLeadModalOpen(true);
  };

  const handleConfirmLeadForm = (e: React.FormEvent) => {
    e.preventDefault();
    const snippet = buildLeadFormBlockHtml({
      headline: leadHeadline,
      subtext: leadSubtext,
      buttonText: leadButtonText,
    });

    if (editingLeadBlockRef.current && editorRef.current?.contains(editingLeadBlockRef.current)) {
      const wrapper = document.createElement('div');
      wrapper.innerHTML = snippet;
      const replacement = wrapper.firstElementChild;
      if (replacement) {
        editingLeadBlockRef.current.replaceWith(replacement);
        emitChange();
      }
      editingLeadBlockRef.current = null;
      setIsEditingLeadBlock(false);
      setLeadModalOpen(false);
      return;
    }

    setLeadModalOpen(false);
    insertBlockHtmlAtSelection(snippet);
  };

  const handleRemoveLeadBlock = () => {
    if (editingLeadBlockRef.current && editorRef.current?.contains(editingLeadBlockRef.current)) {
      editingLeadBlockRef.current.remove();
      emitChange();
    }
    editingLeadBlockRef.current = null;
    setIsEditingLeadBlock(false);
    setLeadModalOpen(false);
  };

  const handleInsertApplyCta = () => {
    insertBlockHtmlAtSelection(
      `<div data-cms-block="apply-cta" contenteditable="false" style="text-align: left">Shoolini University Online Admissions — Apply Now CTA Banner</div><p><br></p>`
    );
  };

  const triggerInsertImage = () => {
    saveCurrentSelection();
    onRequestInsertImage((url, alt) => {
      const cleanUrl = url.trim();
      if (!/^(\/|https?:\/\/)/i.test(cleanUrl)) return;
      insertHtmlSnippet(
        `<img src="${escapeAttr(cleanUrl)}" alt="${escapeAttr(alt || 'Blog image')}" /><p><br></p>`,
        true
      );
    });
  };

  const menuItems: Record<string, Array<{ label: string; action: () => void }>> = {
    File: [
      {
        label: 'Preview Article',
        action: () => onRequestPreview?.(),
      },
      {
        label: 'Reset Draft Body',
        action: () => {
          onChange('<p><br></p>');
          if (editorRef.current) editorRef.current.innerHTML = '<p><br></p>';
        },
      },
    ],
    Edit: [
      { label: 'Undo', action: () => exec('undo') },
      { label: 'Redo', action: () => exec('redo') },
      { label: 'Select All', action: () => exec('selectAll') },
    ],
    View: [
      {
        label: sourceMode ? 'Visual Editor' : 'HTML Source Code',
        action: () => {
          if (!sourceMode) emitChange();
          setSourceMode((s) => !s);
        },
      },
      {
        label: fullscreen ? 'Exit Fullscreen' : 'Fullscreen Mode',
        action: () => setFullscreen((f) => !f),
      },
      { label: 'Preview Article', action: () => onRequestPreview?.() },
    ],
    Insert: [
      { label: 'Lead Form (Apply Now)', action: openLeadFormModal },
      { label: 'Apply Now CTA Banner', action: handleInsertApplyCta },
      { label: 'FAQ Schema Block', action: () => onRequestFaqBlock?.() },
      { label: 'Image from Library', action: triggerInsertImage },
      {
        label: 'Hyperlink',
        action: () => {
          saveCurrentSelection();
          setLinkModalOpen(true);
        },
      },
      { label: 'Comparison Table', action: () => handleInsertTable(2) },
      { label: 'Horizontal Divider', action: () => exec('insertHorizontalRule') },
    ],
    Format: [
      { label: 'Bold', action: () => exec('bold') },
      { label: 'Italic', action: () => exec('italic') },
      { label: 'Underline', action: () => exec('underline') },
      { label: 'Strikethrough', action: () => exec('strikeThrough') },
      { label: 'Clear Formatting', action: () => exec('removeFormat') },
    ],
    Tools: [
      { label: `Word Count: ${wordCount} words`, action: () => setHelpOpen(true) },
      { label: 'Keyboard Shortcuts (Alt+0)', action: () => setHelpOpen((h) => !h) },
    ],
    Table: [
      { label: 'Insert 3×2 Table', action: () => handleInsertTable(2) },
      { label: 'Insert 3×4 Comparison Table', action: () => handleInsertTable(4) },
    ],
  };

  const iconBtnClass =
    'p-1.5 rounded-md hover:bg-gray-100 text-gray-700 hover:text-gray-900 transition-colors cursor-pointer shrink-0';

  return (
    <div
      ref={containerRef}
      className={
        fullscreen
          ? 'fixed inset-3 z-50 border border-gray-300 rounded-xl bg-white shadow-2xl flex flex-col overflow-hidden'
          : 'border border-gray-200 rounded-xl bg-white overflow-hidden'
      }
    >
      {/* Top Menu Bar (File Edit View Insert Format Tools Table) */}
      <div className="bg-white border-b border-gray-200 px-3 py-1.5 flex items-center gap-1 flex-wrap relative">
        {Object.keys(menuItems).map((menuName) => {
          const isOpen = openMenu === menuName;
          return (
            <div key={menuName} className="relative">
              <button
                type="button"
                onClick={() => {
                  setColorPickerOpen(null);
                  setOpenMenu(isOpen ? null : menuName);
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                  isOpen
                    ? 'bg-gray-100 text-gray-900'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                {menuName}
              </button>
              {isOpen && (
                <div className="absolute left-0 top-full mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-40">
                  {menuItems[menuName].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        item.action();
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Multi-row Formatting Toolbar */}
      <div className="bg-white border-b border-gray-200 divide-y divide-gray-100">
        {!sourceMode && (
          <>
            {/* Row 1: Undo/Redo, Block format, B I U S, Text Color, Highlight */}
            <div className="px-3 py-1.5 flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => exec('undo')}
                title="Undo"
                aria-label="Undo"
                className={iconBtnClass}
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => exec('redo')}
                title="Redo"
                aria-label="Redo"
                className={iconBtnClass}
              >
                <Redo2 className="w-4 h-4" />
              </button>

              <span className="w-px h-5 bg-gray-200 mx-1" />

              <select
                aria-label="Text block format"
                defaultValue="P"
                onChange={(e) => {
                  exec('formatBlock', e.target.value);
                  e.target.value = 'P';
                }}
                className="border border-gray-200 rounded-md px-2.5 py-1 text-xs font-medium bg-white text-gray-800 hover:border-gray-300 focus:outline-none cursor-pointer"
              >
                <option value="P">Paragraph</option>
                <option value="H2">Heading 2</option>
                <option value="H3">Heading 3</option>
                <option value="H4">Heading 4</option>
                <option value="BLOCKQUOTE">Blockquote</option>
              </select>

              <span className="w-px h-5 bg-gray-200 mx-1" />

              <button
                type="button"
                onClick={() => exec('bold')}
                title="Bold"
                aria-label="Bold"
                className={iconBtnClass}
              >
                <Bold className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => exec('italic')}
                title="Italic"
                aria-label="Italic"
                className={iconBtnClass}
              >
                <Italic className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => exec('underline')}
                title="Underline"
                aria-label="Underline"
                className={iconBtnClass}
              >
                <Underline className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => exec('strikeThrough')}
                title="Strikethrough"
                aria-label="Strikethrough"
                className={iconBtnClass}
              >
                <Strikethrough className="w-4 h-4" />
              </button>

              <span className="w-px h-5 bg-gray-200 mx-1" />

              {/* Text Color Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setColorPickerOpen((c) => (c === 'text' ? null : 'text'))}
                  title="Text Color"
                  className="px-1.5 py-1 rounded-md hover:bg-gray-100 text-gray-700 inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <Baseline className="w-4 h-4" />
                  <ChevronDown className="w-3 h-3 text-gray-400" />
                </button>
                {colorPickerOpen === 'text' && (
                  <div className="absolute left-0 top-full mt-1 p-2 bg-white border border-gray-200 rounded-lg shadow-lg flex items-center gap-1.5 z-40">
                    {TEXT_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Set text color ${hex}`}
                        onClick={() => {
                          exec('foreColor', hex);
                          setColorPickerOpen(null);
                        }}
                        className="w-5 h-5 rounded-full border border-gray-300 cursor-pointer"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Highlight Color Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setColorPickerOpen((c) => (c === 'bg' ? null : 'bg'))}
                  title="Highlight Color"
                  className="px-1.5 py-1 rounded-md hover:bg-gray-100 text-gray-700 inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <Highlighter className="w-4 h-4" />
                  <ChevronDown className="w-3 h-3 text-gray-400" />
                </button>
                {colorPickerOpen === 'bg' && (
                  <div className="absolute left-0 top-full mt-1 p-2 bg-white border border-gray-200 rounded-lg shadow-lg flex items-center gap-1.5 z-40">
                    {HIGHLIGHT_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Highlight ${hex}`}
                        onClick={() => {
                          exec('hiliteColor', hex);
                          setColorPickerOpen(null);
                        }}
                        className="w-5 h-5 rounded-full border border-gray-300 cursor-pointer"
                        style={{
                          backgroundColor: hex === 'transparent' ? '#FFFFFF' : hex,
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Row 2: Alignments, Lists, Outdent/Indent */}
            <div className="px-3 py-1.5 flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => exec('justifyLeft')}
                title="Align Left"
                aria-label="Align Left"
                className={iconBtnClass}
              >
                <AlignLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => exec('justifyCenter')}
                title="Align Center"
                aria-label="Align Center"
                className={iconBtnClass}
              >
                <AlignCenter className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => exec('justifyRight')}
                title="Align Right"
                aria-label="Align Right"
                className={iconBtnClass}
              >
                <AlignRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => exec('justifyFull')}
                title="Justify"
                aria-label="Justify"
                className={iconBtnClass}
              >
                <AlignJustify className="w-4 h-4" />
              </button>

              <span className="w-px h-5 bg-gray-200 mx-1" />

              <button
                type="button"
                onClick={() => exec('insertUnorderedList')}
                title="Bullet List"
                aria-label="Bullet List"
                className={iconBtnClass}
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => exec('insertOrderedList')}
                title="Numbered List"
                aria-label="Numbered List"
                className={iconBtnClass}
              >
                <ListOrdered className="w-4 h-4" />
              </button>

              <span className="w-px h-5 bg-gray-200 mx-1" />

              <button
                type="button"
                onClick={() => exec('outdent')}
                title="Decrease Indent"
                aria-label="Decrease Indent"
                className={iconBtnClass}
              >
                <Outdent className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => exec('indent')}
                title="Increase Indent"
                aria-label="Increase Indent"
                className={iconBtnClass}
              >
                <Indent className="w-4 h-4" />
              </button>
            </div>

            {/* Row 3: Link, Unlink, Image, Table, ? FAQ Block, Lead Form */}
            <div className="px-3 py-1.5 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  saveCurrentSelection();
                  setLinkModalOpen(true);
                }}
                title="Insert Link"
                aria-label="Insert Link"
                className={iconBtnClass}
              >
                <Link2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => exec('unlink')}
                title="Remove Link"
                aria-label="Remove Link"
                className={iconBtnClass}
              >
                <Unlink className="w-4 h-4" />
              </button>

              <span className="w-px h-5 bg-gray-200 mx-0.5" />

              <button
                type="button"
                onClick={triggerInsertImage}
                title="Insert Image"
                aria-label="Insert Image"
                className={iconBtnClass}
              >
                <ImageIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleInsertTable(2)}
                title="Insert Table"
                aria-label="Insert Table"
                className={iconBtnClass}
              >
                <Table className="w-4 h-4" />
              </button>

              <span className="w-px h-5 bg-gray-200 mx-0.5" />

              <button
                type="button"
                onClick={() => onRequestFaqBlock?.()}
                className="px-2.5 py-1 rounded-md hover:bg-gray-100 text-xs font-medium text-gray-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <HelpCircle className="w-3.5 h-3.5 text-gray-700" />
                <span>FAQ Block</span>
              </button>

              <button
                type="button"
                onClick={openLeadFormModal}
                className="px-2.5 py-1 rounded-md hover:bg-gray-100 text-xs font-medium text-gray-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 text-gray-700" />
                <span>Lead Form</span>
              </button>
            </div>
          </>
        )}

        {/* Row 4: HTML Code, Fullscreen, Preview, Clear Formatting */}
        <div className="px-3 py-1.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (!sourceMode) emitChange();
              setSourceMode((s) => !s);
            }}
            title={sourceMode ? 'Switch to Visual Editor' : 'View HTML Source'}
            className={`p-1.5 rounded-md inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
              sourceMode
                ? 'bg-[#0B1D3D] text-white px-2.5'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Code2 className="w-4 h-4" />
            {sourceMode && <span>Visual Mode</span>}
          </button>

          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            title={fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            aria-label="Toggle Fullscreen"
            className={iconBtnClass}
          >
            {fullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          {onRequestPreview && (
            <button
              type="button"
              onClick={onRequestPreview}
              title="Preview Article"
              aria-label="Preview Article"
              className={iconBtnClass}
            >
              <Eye className="w-4 h-4" />
            </button>
          )}

          {!sourceMode && (
            <button
              type="button"
              onClick={() => exec('removeFormat')}
              title="Clear Formatting"
              aria-label="Clear Formatting"
              className={iconBtnClass}
            >
              <RemoveFormatting className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Editor Surface with Embedded Lead Form Card Styled to Match Screenshot 2 */}
      {sourceMode ? (
        <textarea
          rows={16}
          value={valueHtml}
          onChange={(e) => onChange(sanitizeBlogHtml(e.target.value))}
          className={`w-full p-4 text-xs font-mono text-gray-800 bg-gray-50 focus:outline-none leading-relaxed ${
            fullscreen ? 'flex-1 resize-none' : 'min-h-[380px]'
          }`}
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          onClick={handleEditorClick}
          className={`${
            fullscreen ? 'flex-1' : 'min-h-[380px] max-h-[640px]'
          } overflow-y-auto p-4 sm:p-5 text-[15px] text-gray-800 leading-relaxed focus:outline-none [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-[#1B3C87] [&_h3]:mt-4 [&_h3]:mb-1.5 [&_h4]:font-bold [&_h4]:mt-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-4 [&_blockquote]:border-[#DC2626] [&_blockquote]:pl-3 [&_blockquote]:italic [&_table]:w-full [&_table]:border-collapse [&_th]:bg-[#0B1D3D] [&_th]:text-white [&_th]:p-2 [&_td]:border [&_td]:border-gray-300 [&_td]:p-2 [&_a]:text-[#DC2626] [&_a]:underline [&_img]:rounded-lg [&_img]:max-h-64 [&_img]:my-3 [&_div[data-cms-block='apply-cta']]:my-3 [&_div[data-cms-block='apply-cta']]:p-3 [&_div[data-cms-block='apply-cta']]:rounded-lg [&_div[data-cms-block='apply-cta']]:bg-[#FFF4F5] [&_div[data-cms-block='apply-cta']]:border [&_div[data-cms-block='apply-cta']]:border-pink-200 [&_div[data-cms-block='apply-cta']]:text-xs [&_div[data-cms-block='apply-cta']]:font-bold [&_div[data-cms-block='apply-cta']]:text-[#DC2626] [&_div[data-cms-block='lead-form']]:my-5 [&_div[data-cms-block='lead-form']]:relative [&_div[data-cms-block='lead-form']]:overflow-hidden [&_div[data-cms-block='lead-form']]:rounded-2xl [&_div[data-cms-block='lead-form']]:bg-[#0B1D3D] [&_div[data-cms-block='lead-form']]:px-6 [&_div[data-cms-block='lead-form']]:py-7 [&_div[data-cms-block='lead-form']]:text-white [&_div[data-cms-block='lead-form']]:shadow-lg [&_div[data-cms-block='lead-form']]:cursor-pointer [&_div[data-cms-block='lead-form']]:select-none [&_span[data-lead-part='circle']]:pointer-events-none [&_span[data-lead-part='circle']]:absolute [&_span[data-lead-part='circle']]:-top-12 [&_span[data-lead-part='circle']]:-right-10 [&_span[data-lead-part='circle']]:w-44 [&_span[data-lead-part='circle']]:h-44 [&_span[data-lead-part='circle']]:rounded-full [&_span[data-lead-part='circle']]:bg-[#3A254E]/55 [&_span[data-lead-part='title']]:relative [&_span[data-lead-part='title']]:z-10 [&_span[data-lead-part='title']]:block [&_span[data-lead-part='title']]:text-center [&_span[data-lead-part='title']]:font-display [&_span[data-lead-part='title']]:text-xl [&_span[data-lead-part='title']]:font-extrabold [&_span[data-lead-part='title']]:text-white [&_span[data-lead-part='subtext']]:relative [&_span[data-lead-part='subtext']]:z-10 [&_span[data-lead-part='subtext']]:block [&_span[data-lead-part='subtext']]:text-center [&_span[data-lead-part='subtext']]:text-xs [&_span[data-lead-part='subtext']]:sm:text-sm [&_span[data-lead-part='subtext']]:text-slate-300 [&_span[data-lead-part='subtext']]:mt-1.5 [&_span[data-lead-part='grid']]:relative [&_span[data-lead-part='grid']]:z-10 [&_span[data-lead-part='grid']]:grid [&_span[data-lead-part='grid']]:grid-cols-1 [&_span[data-lead-part='grid']]:sm:grid-cols-2 [&_span[data-lead-part='grid']]:gap-3.5 [&_span[data-lead-part='grid']]:mt-6 [&_span[data-lead-part='field']]:block [&_span[data-lead-part='field']]:bg-white [&_span[data-lead-part='field']]:text-gray-500 [&_span[data-lead-part='field']]:rounded-lg [&_span[data-lead-part='field']]:px-4 [&_span[data-lead-part='field']]:py-3 [&_span[data-lead-part='field']]:text-sm [&_span[data-lead-part='select']]:flex [&_span[data-lead-part='select']]:items-center [&_span[data-lead-part='select']]:justify-between [&_span[data-lead-part='select']]:bg-white [&_span[data-lead-part='select']]:text-gray-800 [&_span[data-lead-part='select']]:rounded-lg [&_span[data-lead-part='select']]:px-4 [&_span[data-lead-part='select']]:py-3 [&_span[data-lead-part='select']]:text-sm [&_span[data-lead-part='select']]:after:content-['▾'] [&_span[data-lead-part='select']]:after:text-gray-500 [&_span[data-lead-part='btn']]:relative [&_span[data-lead-part='btn']]:z-10 [&_span[data-lead-part='btn']]:block [&_span[data-lead-part='btn']]:w-full [&_span[data-lead-part='btn']]:mt-3.5 [&_span[data-lead-part='btn']]:bg-[#DC2626] [&_span[data-lead-part='btn']]:text-white [&_span[data-lead-part='btn']]:font-bold [&_span[data-lead-part='btn']]:text-sm [&_span[data-lead-part='btn']]:text-center [&_span[data-lead-part='btn']]:py-3.5 [&_span[data-lead-part='btn']]:rounded-lg`}
        />
      )}

      {/* Editor Footer Bar */}
      <div className="bg-white border-t border-gray-200 px-4 py-2 flex items-center justify-between text-xs text-gray-500">
        <button
          type="button"
          onClick={() => setHelpOpen((h) => !h)}
          className="hover:text-gray-800 cursor-pointer"
        >
          Press Alt+0 for help
        </button>
        <span className="tabular-nums font-medium">{wordCount} words</span>
      </div>

      {/* Shortcuts Help Panel */}
      {helpOpen && (
        <div className="border-t border-gray-200 bg-[#F8FAFC] px-4 py-3 text-xs text-gray-600 flex flex-wrap items-center justify-between gap-2">
          <span>
            Shortcuts: <strong>Ctrl+B</strong> Bold · <strong>Ctrl+I</strong> Italic ·{' '}
            <strong>Ctrl+U</strong> Underline · <strong>Ctrl+Z</strong> Undo · Click any inserted{' '}
            <strong>Lead Form</strong> card to edit its headline, subtext, or button text.
          </span>
          <button
            type="button"
            onClick={() => setHelpOpen(false)}
            className="font-semibold text-[#DC2626] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Insert Lead Capture Form Modal — Matches Screenshot 1 */}
      {leadModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Insert Lead Capture Form"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setLeadModalOpen(false)}
        >
          <form
            onSubmit={handleConfirmLeadForm}
            className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-gray-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 pt-5 pb-3 flex items-center justify-between">
              <h4 className="font-display text-lg font-semibold text-gray-900">
                {isEditingLeadBlock ? 'Edit Lead Capture Form' : 'Insert Lead Capture Form'}
              </h4>
              <button
                type="button"
                onClick={() => setLeadModalOpen(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-2 space-y-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Form Headline</label>
                <input
                  ref={headlineInputRef}
                  type="text"
                  autoFocus
                  maxLength={140}
                  placeholder="Get Free Counseling"
                  value={leadHeadline}
                  onChange={(e) => setLeadHeadline(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0066E0] focus:border-[#0066E0]"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Subtext (Optional)</label>
                <input
                  type="text"
                  maxLength={260}
                  placeholder="Fill the form and our team will call you back"
                  value={leadSubtext}
                  onChange={(e) => setLeadSubtext(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0066E0] focus:border-[#0066E0]"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Button Text</label>
                <input
                  type="text"
                  maxLength={60}
                  placeholder="Apply Now"
                  value={leadButtonText}
                  onChange={(e) => setLeadButtonText(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0066E0] focus:border-[#0066E0]"
                />
              </div>
            </div>

            <div className="px-6 py-4 mt-1 flex items-center justify-between gap-2">
              {isEditingLeadBlock ? (
                <button
                  type="button"
                  onClick={handleRemoveLeadBlock}
                  className="px-3.5 py-2 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  Remove Form
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setLeadModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#F1F3F5] hover:bg-gray-200 text-sm font-semibold text-gray-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0066E0] hover:bg-[#0055BF] text-sm font-semibold text-white cursor-pointer"
                >
                  {isEditingLeadBlock ? 'Update Form' : 'Insert Form'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Insert Link Inline Modal */}
      {linkModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setLinkModalOpen(false)}
        >
          <div
            className="bg-white rounded-xl max-w-sm w-full p-5 shadow-xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="font-display font-bold text-gray-900">Insert Hyperlink</h4>
            <input
              type="text"
              placeholder="Link label text"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="url"
              placeholder="https://... or /shoolini-university-online"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="px-3 py-1.5 rounded text-xs font-semibold text-gray-600 border border-gray-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const cleanUrl = linkUrl.trim();
                  if (/^(https?:\/\/|\/)/i.test(cleanUrl)) {
                    const label = escapeText(linkText || cleanUrl);
                    insertHtmlSnippet(`<a href="${escapeAttr(cleanUrl)}">${label}</a> `, true);
                  }
                  setLinkModalOpen(false);
                  setLinkText('');
                }}
                className="px-3 py-1.5 rounded text-xs font-semibold bg-[#DC2626] text-white cursor-pointer"
              >
                Insert
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
