import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCartShopping } from '@fortawesome/free-solid-svg-icons';
import { faDiscord, faSteam } from '@fortawesome/free-brands-svg-icons';
import navItems from '../navItems.json';
import ThemeToggle from './ThemeToggle';
import GlobalSearch, { SearchTrigger } from './GlobalSearch';
import { SITE_LINKS } from '../config/siteConfig';
import { useAuth } from '../context/AuthContext';
import { getSteamLoginUrl } from '../utils/steamAuth';

const EXTERNAL_ICONS = {
  store: faCartShopping,
  discord: faDiscord,
};

const resolveHref = (item) => (item.linkKey ? SITE_LINKS[item.linkKey] : item.href);

const isPathActive = (href, pathname) => {
  if (!href) return false;
  if (href === '/') return pathname === '/';
  if (href === '/mods') return pathname === '/mods' || pathname.startsWith('/mod-ids/');
  if (href === '/dashboard/overview') {
    return pathname === '/dashboard' || pathname.startsWith('/dashboard/');
  }
  return pathname === href;
};

const NavItem = ({
  item,
  isMobile,
  isActive,
  pathname,
  onDropdownToggle,
  onDropdownEnter,
  onDropdownLeave,
  onCloseDropdown,
  onCloseMobileMenu,
}) => {
  const isDropdown = item.dropdown;
  const isCurrentRoute = !isDropdown && !item.external && isPathActive(item.href, pathname);
  const hasActiveChild =
    isDropdown &&
    item.items.some(
      (subItem) => !subItem.external && !subItem.directLink && !subItem.action && isPathActive(subItem.href, pathname)
    );

  const commonClasses = `
    group py-2 font-semibold hover:text-green-500 dark:hover:text-green-400 transition duration-300
    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 rounded
    ${isMobile ? 'block w-full px-4 text-left' : 'inline-block relative px-2.5 2xl:px-4 whitespace-nowrap'}
  `;

  const activeTextClass =
    isCurrentRoute || hasActiveChild
      ? 'text-green-500 dark:text-green-400'
      : 'text-gray-500 dark:text-[#a1a1aa]';

  const handleClick = isDropdown ? () => onDropdownToggle(item.name) : undefined;
  const handleMouseEnter = !isMobile && isDropdown ? () => onDropdownEnter(item.name) : undefined;
  const handleMouseLeave = !isMobile && isDropdown ? onDropdownLeave : undefined;

  return (
    <div
      className={isMobile ? 'w-full' : 'relative'}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {isDropdown ? (
        <button
          type="button"
          onClick={handleClick}
          className={`cursor-pointer ${commonClasses} ${
            !isMobile && isActive ? 'text-green-500 dark:text-green-400' : activeTextClass
          }`}
          aria-haspopup="true"
          aria-expanded={isActive}
        >
          {item.name}
          {!isMobile && (
            <span
              className={`absolute bottom-0 left-0 w-full h-1 bg-green-500 transform transition-transform duration-300 ${
                isActive || hasActiveChild ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
              }`}
            />
          )}
        </button>
      ) : item.external ? (
        <a
          href={resolveHref(item)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={item.name}
          title={item.name}
          className={`${commonClasses} text-gray-500 dark:text-[#a1a1aa]`}
        >
          {!isMobile && EXTERNAL_ICONS[item.linkKey] ? (
            <>
              <span className="inline-flex items-center xl:hidden">
                <FontAwesomeIcon
                  icon={EXTERNAL_ICONS[item.linkKey]}
                  className="w-5 h-5"
                  aria-hidden="true"
                />
              </span>
              <span className="hidden xl:inline">{item.name}</span>
            </>
          ) : (
            item.name
          )}
          {!isMobile && (
            <span className="absolute bottom-0 left-0 w-full h-1 bg-green-500 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300" />
          )}
        </a>
      ) : (
        <Link
          to={item.href}
          aria-current={isCurrentRoute ? 'page' : undefined}
          onClick={() => {
            if (isMobile) onCloseMobileMenu();
          }}
          className={`${commonClasses} ${activeTextClass}`}
        >
          {item.name}
          {!isMobile && (
            <span
              className={`absolute bottom-0 left-0 w-full h-1 bg-green-500 transform transition-transform duration-300 ${
                isCurrentRoute ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
              }`}
            />
          )}
        </Link>
      )}
      {isDropdown && isActive && (
        <div className={`z-20 ${isMobile ? 'w-full' : 'absolute left-0 top-full pt-2 w-52'}`}>
          <div className="bg-white dark:bg-[#1a1a20] shadow-lg border border-border overflow-hidden">
            {item.items.map((subItem) => {
              const isSubActive =
                !subItem.external && !subItem.directLink && !subItem.action && isPathActive(subItem.href, pathname);

              if (subItem.action) {
                return (
                  <button
                    key={subItem.name}
                    type="button"
                    onClick={() => {
                      onCloseDropdown();
                      if (isMobile) onCloseMobileMenu();
                      subItem.action();
                    }}
                    className="w-full text-left block px-4 py-2 text-sm text-gray-700 dark:text-[#fafafa] hover:bg-green-500 hover:text-white transition-colors cursor-pointer"
                  >
                    {subItem.name}
                  </button>
                );
              }

              if (subItem.directLink) {
                return (
                  <a
                    key={subItem.name}
                    href={subItem.href}
                    onClick={() => {
                      onCloseDropdown();
                      if (isMobile) onCloseMobileMenu();
                    }}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-[#fafafa] hover:bg-green-500 hover:text-white transition-colors"
                  >
                    {subItem.icon && (
                      <FontAwesomeIcon icon={subItem.icon} className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{subItem.name}</span>
                  </a>
                );
              }

              return subItem.external ? (
                <a
                  key={subItem.name}
                  href={resolveHref(subItem)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onCloseDropdown}
                  className="block px-4 py-2 text-sm text-gray-700 dark:text-[#fafafa] hover:bg-green-500 hover:text-white transition-colors"
                >
                  {subItem.name}
                </a>
              ) : (
                <Link
                  key={subItem.name}
                  to={subItem.href}
                  aria-current={isSubActive ? 'page' : undefined}
                  onClick={() => {
                    onCloseDropdown();
                    if (isMobile) onCloseMobileMenu();
                  }}
                  className={`block px-4 py-2 text-sm transition-colors ${
                    isSubActive
                      ? 'bg-green-500/15 text-green-600 dark:text-green-400 font-semibold'
                      : 'text-gray-700 dark:text-[#fafafa] hover:bg-green-500 hover:text-white'
                  }`}
                >
                  {subItem.name}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const Navbar = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { authenticated: isAuthenticated, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const timeoutRef = useRef(null);

  const handleLogout = useCallback(async () => {
    if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) {
      navigate('/', { replace: true });
    }
    try {
      await logout({ clearOnError: true });
    } catch {
      // Local auth state is cleared by clearOnError even if the network request fails
    }
  }, [logout, navigate, pathname]);

  const resolvedNavItems = useMemo(
    () =>
      navItems.map((item) => {
        if (!item.authMenu) return item;
        return {
          ...item,
          items: isAuthenticated
            ? [
                { name: 'Dashboard', href: '/dashboard/overview' },
                { name: 'Log out', action: handleLogout },
              ]
            : [
                {
                  name: 'Log in with Steam',
                  href: getSteamLoginUrl('/dashboard/overview'),
                  directLink: true,
                  icon: faSteam,
                },
              ],
        };
      }),
    [isAuthenticated, handleLogout]
  );

  const openSearch = useCallback(() => {
    setIsMobileMenuOpen(false);
    setActiveDropdown(null);
    setIsSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setIsSearchOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const toggleMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(prev => !prev);
  }, []);

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  const closeDropdown = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setActiveDropdown(null);
  }, []);

  const handleDropdownToggle = useCallback((dropdownName) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setActiveDropdown(prev => prev === dropdownName ? null : dropdownName);
  }, []);

  const handleDropdownEnter = useCallback((dropdownName) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setActiveDropdown(dropdownName);
  }, []);

  const handleDropdownLeave = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 150);
  }, []);

  return (
    <nav className="bg-white dark:bg-[#131316] shadow-lg border-b border-border transition-colors duration-200">
      <div className="max-w-8xl mx-auto px-4">
        <div className="flex justify-between items-center">
          <div className="flex space-x-7">
            <Link
              to="/"
              onClick={() => {
                if (isMobileMenuOpen) setIsMobileMenuOpen(false);
              }}
              className="flex items-center py-4 px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 rounded"
            >
              <img src="/logo512.png" alt="Logo" className="h-10 w-10 mr-2"/>
              <span className="font-semibold text-gray-500 dark:text-[#fafafa] text-lg whitespace-nowrap">Cable Creative RP</span>
            </Link>
          </div>
          <div className="hidden min-[1120px]:flex items-center space-x-1">
            {resolvedNavItems.map((item, index) => {
              const isFirstExternal = item.external && !resolvedNavItems[index - 1]?.external;
              return (
                <React.Fragment key={item.name}>
                  {isFirstExternal && (
                    <span
                      aria-hidden="true"
                      className="h-9 mx-2 2xl:mx-3 border-l border-border"
                    />
                  )}
                  <NavItem
                    item={item}
                    isMobile={false}
                    isActive={activeDropdown === item.name}
                    pathname={pathname}
                    onDropdownToggle={handleDropdownToggle}
                    onDropdownEnter={handleDropdownEnter}
                    onDropdownLeave={handleDropdownLeave}
                    onCloseDropdown={closeDropdown}
                    onCloseMobileMenu={closeMobileMenu}
                  />
                </React.Fragment>
              );
            })}
            <span
              aria-hidden="true"
              className="h-9 mx-2 2xl:mx-3 border-l border-border"
            />
            <div className="flex items-center gap-2">
              <SearchTrigger onClick={openSearch} />
              <ThemeToggle />
            </div>
          </div>
          <div className="min-[1120px]:hidden flex items-center space-x-2">
            <SearchTrigger onClick={openSearch} />
            <ThemeToggle />
            <button
              className="cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-green-500 rounded p-1"
              onClick={toggleMobileMenu}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            >
              <svg className="w-6 h-6 text-gray-500 hover:text-green-500 dark:text-[#a1a1aa] dark:hover:text-green-400"
                fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                <path d="M4 6h16M4 12h16M4 18h16"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>
      {isMobileMenuOpen && (
        <div className="min-[1120px]:hidden bg-white dark:bg-[#131316] shadow-lg z-20 border-t border-border">
          {resolvedNavItems.map((item) => (
            <NavItem
              key={item.name}
              item={item}
              isMobile={true}
              isActive={activeDropdown === item.name}
              pathname={pathname}
              onDropdownToggle={handleDropdownToggle}
              onDropdownEnter={handleDropdownEnter}
              onDropdownLeave={handleDropdownLeave}
              onCloseDropdown={closeDropdown}
              onCloseMobileMenu={closeMobileMenu}
            />
          ))}
        </div>
      )}
      <GlobalSearch isOpen={isSearchOpen} onOpen={openSearch} onClose={closeSearch} />
    </nav>
  );
};

export default Navbar;