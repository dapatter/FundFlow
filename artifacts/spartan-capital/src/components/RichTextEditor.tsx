import { useRef, useEffect } from 'react';
import { Button } from './ui/button';
import { Bold, Italic, List, Link2, Image as ImageIcon, Heading1, Heading2, AlignLeft, AlignCenter, AlignRight, Building2, PenTool } from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export function RichTextEditor({ value, onChange, placeholder = "Start typing or paste content..." }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  // Update editor content when value changes externally (e.g., template loading)
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    
    // Check if pasted content includes images
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = (event) => {
            const img = document.createElement('img');
            img.src = event.target?.result as string;
            img.style.maxWidth = '100%';
            img.style.height = 'auto';
            
            const selection = window.getSelection();
            if (selection && selection.rangeCount > 0) {
              const range = selection.getRangeAt(0);
              range.deleteContents();
              range.insertNode(img);
              range.collapse(false);
            }
            
            handleInput();
          };
          reader.readAsDataURL(blob);
        }
        return;
      }
    }
  };

  const insertImage = () => {
    const url = prompt('Enter image URL:');
    if (url) {
      execCommand('insertImage', url);
      handleInput();
    }
  };

  const insertLink = () => {
    const url = prompt('Enter link URL:');
    if (url) {
      execCommand('createLink', url);
      handleInput();
    }
  };

  const insertLogoPlaceholder = () => {
    const logoHtml = `
      <div style="text-align: center; margin: 20px 0; padding: 20px; border: 2px dashed #ccc; background: #f9f9f9;">
        <p style="margin: 0; color: #666; font-size: 14px; font-weight: 600;">LOGO PLACEHOLDER</p>
        <p style="margin: 5px 0 0 0; color: #999; font-size: 12px;">Replace this with your company logo</p>
      </div>
    `;
    document.execCommand('insertHTML', false, logoHtml);
    handleInput();
    editorRef.current?.focus();
  };

  const insertSignaturePlaceholder = () => {
    const signatureHtml = `
      <div style="margin: 30px 0 20px 0; padding: 20px; border: 2px dashed #ccc; background: #f9f9f9;">
        <p style="margin: 0; color: #666; font-size: 14px; font-weight: 600;">SIGNATURE PLACEHOLDER</p>
        <p style="margin: 5px 0 0 0; color: #999; font-size: 12px;">Replace with your signature (name, title, contact info)</p>
      </div>
    `;
    document.execCommand('insertHTML', false, signatureHtml);
    handleInput();
    editorRef.current?.focus();
  };

  return (
    <div className="border border-border rounded-md overflow-hidden">
      {/* Toolbar */}
      <div className="flex gap-1 p-2 border-b border-border bg-muted/30 flex-wrap">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {execCommand('formatBlock', '<h1>'); handleInput();}}
          className="h-8 px-2"
          data-testid="button-wysiwyg-h1"
        >
          <Heading1 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {execCommand('formatBlock', '<h2>'); handleInput();}}
          className="h-8 px-2"
          data-testid="button-wysiwyg-h2"
        >
          <Heading2 className="h-4 w-4" />
        </Button>
        <div className="w-px h-8 bg-border mx-1" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {execCommand('bold'); handleInput();}}
          className="h-8 px-2"
          data-testid="button-wysiwyg-bold"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {execCommand('italic'); handleInput();}}
          className="h-8 px-2"
          data-testid="button-wysiwyg-italic"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <div className="w-px h-8 bg-border mx-1" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {execCommand('insertUnorderedList'); handleInput();}}
          className="h-8 px-2"
          data-testid="button-wysiwyg-list"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {execCommand('justifyLeft'); handleInput();}}
          className="h-8 px-2"
          data-testid="button-wysiwyg-align-left"
        >
          <AlignLeft className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {execCommand('justifyCenter'); handleInput();}}
          className="h-8 px-2"
          data-testid="button-wysiwyg-align-center"
        >
          <AlignCenter className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {execCommand('justifyRight'); handleInput();}}
          className="h-8 px-2"
          data-testid="button-wysiwyg-align-right"
        >
          <AlignRight className="h-4 w-4" />
        </Button>
        <div className="w-px h-8 bg-border mx-1" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={insertLink}
          className="h-8 px-2"
          data-testid="button-wysiwyg-link"
        >
          <Link2 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={insertImage}
          className="h-8 px-2"
          data-testid="button-wysiwyg-image"
        >
          <ImageIcon className="h-4 w-4" />
        </Button>
        <div className="w-px h-8 bg-border mx-1" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={insertLogoPlaceholder}
          className="h-8 px-2"
          data-testid="button-wysiwyg-logo"
        >
          <Building2 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={insertSignaturePlaceholder}
          className="h-8 px-2"
          data-testid="button-wysiwyg-signature"
        >
          <PenTool className="h-4 w-4" />
        </Button>
      </div>

      {/* Editor */}
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onPaste={handlePaste}
        className="min-h-[400px] p-4 focus:outline-none prose prose-sm max-w-none dark:prose-invert"
        data-testid="wysiwyg-editor"
        suppressContentEditableWarning
      >
        {!value && <p className="text-muted-foreground">{placeholder}</p>}
      </div>
    </div>
  );
}
