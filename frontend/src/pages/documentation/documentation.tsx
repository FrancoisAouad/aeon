import React, { useState } from 'react';
import './documentation.scss';

interface DocFile {
    name: string;
    path: string;
}

export const DocsViewer: React.FC = () => {
    const docFiles = import.meta.glob('/src/docs/*.html', { eager: true, query: 'url' });

    const [selectedFile, setSelectedFile] = useState<string>('');
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);

    const fileList: DocFile[] = Object.keys(docFiles).map(path => {
        const filename = path.split('/').pop() || '';
        const displayName = filename.replace('.html', '');

        const fileModule = docFiles[path] as { default: string };
        const fileUrl = fileModule.default;

        return {
            name: displayName,
            path: fileUrl
        };
    });


    const filteredFiles = fileList.filter(file =>
        file.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleRender = (): void => {
        if (selectedFile) {
            window.open(selectedFile, '_blank');
            setIsDropdownOpen(false);
        } else {
            alert('Please select a file first!');
        }
    };

    const handleSelectFile = (path: string): void => {
        setSelectedFile(path);
        setIsDropdownOpen(false);
        setSearchTerm('');
    };

    const getSelectedFileName = (): string => {
        return fileList.find(f => f.path === selectedFile)?.name || '';
    };

    return (
        <div className="docs-viewer">
            <div className="docs-viewer__container">
                <div className="docs-viewer__inner">
                    <div className="docs-viewer__icon">📚</div>
                    <h2 className="docs-viewer__title">Documentation Viewer</h2>
                    <p className="docs-viewer__subtitle">
                        Browse and open your documentation files instantly
                    </p>

                    <div className="docs-viewer__controls">
                        <div className="docs-viewer__dropdown-wrapper">
                            <div
                                className="docs-viewer__dropdown-display"
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                            >
                                {selectedFile ? getSelectedFileName() : 'Select a document to view'}
                            </div>

                            {isDropdownOpen && (
                                <div className="docs-viewer__dropdown-menu">
                                    <div className="docs-viewer__search-wrapper">
                                        <input
                                            type="text"
                                            placeholder="🔍 Search documents..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="docs-viewer__search"
                                            onClick={(e) => e.stopPropagation()}
                                        />
                                    </div>
                                    <div className="docs-viewer__options">
                                        {filteredFiles.length > 0 ? (
                                            filteredFiles.map((file, index) => (
                                                <div
                                                    key={index}
                                                    className={`docs-viewer__option ${selectedFile === file.path ? 'docs-viewer__option--selected' : ''}`}
                                                    onClick={() => handleSelectFile(file.path)}
                                                >
                                                    📄 {file.name}
                                                </div>
                                            ))
                                        ) : (
                                            <div className="docs-viewer__option docs-viewer__option--empty">
                                                No documents found
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        <button
                            onClick={handleRender}
                            className="docs-viewer__button"
                            disabled={!selectedFile}
                        >
                            🚀 Open Document
                        </button>
                    </div>

                    {selectedFile && (
                        <div className="docs-viewer__preview">
                            <p className="docs-viewer__selected-text">
                                Ready to open: <strong>{getSelectedFileName()}</strong>
                            </p>
                        </div>
                    )}

                    <div className="docs-viewer__file-count">
                        {fileList.length} {fileList.length === 1 ? 'document' : 'documents'} available
                    </div>
                </div>
            </div>
        </div>
    );
};

