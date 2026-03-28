import './side-bar-icon.scss';

export const SidebarIcon = ({ icon: IconComponent, selected }: any) => {
  const wrapperClass = `icon-wrapper ${selected ? 'selected' : ''}`;

  return (
    <div className={wrapperClass}>
      <IconComponent
        className="svg-icon"
      />
    </div>
  );
};