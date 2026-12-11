const ContentWrapper = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="w-full max-w-[var(--content)] mx-auto px-[var(--gutter)]">
      {children}
    </div>
  );
};

export default ContentWrapper;
