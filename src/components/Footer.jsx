import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React from "react";
import { Link } from "react-router-dom";
import { faCartShopping, faServer } from "@fortawesome/free-solid-svg-icons";
import { faDiscord, faSteam } from "@fortawesome/free-brands-svg-icons";
import {
  SITE_NAME,
  FOUNDED_YEAR,
  AUTHOR_GITHUB_URL,
  STORE_URL,
  DISCORD_INVITE_URL,
  STEAM_WORKSHOP_COLLECTION_URL,
  SERVER_CONNECT_URL,
} from "../config/siteConfig";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-200 dark:bg-[#131316] shadow-lg mt-auto transition-colors duration-200">
      <div className="block py-1 bg-gradient-to-r from-green-400 to-green-500"></div>
      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="text-center mb-4">
          <p className="text-gray-500 dark:text-[#a1a1aa]">
            © {FOUNDED_YEAR} - {currentYear} {SITE_NAME}. All rights reserved.
          </p>
          <p className="text-gray-500 dark:text-[#a1a1aa]">
            Made with ❤️ by <a 
              href={AUTHOR_GITHUB_URL} 
              aria-label="CheeseLad's GitHub Profile" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="hover:text-green-500 hover:shadow-green-500 text-gray-800 dark:text-white"
            >CheeseLad</a>
          </p>
          <p className="mt-1 text-sm text-gray-500 dark:text-[#a1a1aa] flex items-center justify-center gap-2">
            <Link
              to="/privacy-policy"
              className="hover:text-green-500 dark:hover:text-green-400 transition-colors underline underline-offset-2"
            >
              Privacy Policy
            </Link>
            <Link
              to="/terms-of-service"
              className="hover:text-green-500 dark:hover:text-green-400 transition-colors underline underline-offset-2"
            >
              Terms of Service
            </Link>
          </p>
        </div>
        <div className="flex justify-center space-x-6">
          <a
            href={STORE_URL}
            aria-label="Cable Network Store"
            className="text-2xl text-green-500 hover:text-green-600 dark:hover:text-green-400 transition duration-300"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FontAwesomeIcon icon={faCartShopping} />
          </a>
          <a
            href={DISCORD_INVITE_URL}
            aria-label="Discord Server"
            className="text-2xl text-green-500 hover:text-green-600 dark:hover:text-green-400 transition duration-300"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FontAwesomeIcon icon={faDiscord} />
          </a>
          <a
            href={STEAM_WORKSHOP_COLLECTION_URL}
            aria-label="Steam Workshop Collection"
            className="text-2xl text-green-500 hover:text-green-600 dark:hover:text-green-400 transition duration-300"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FontAwesomeIcon icon={faSteam} />
          </a>
          <a
            href={SERVER_CONNECT_URL}
            aria-label="Connect to Unturned Server"
            className="text-2xl text-green-500 hover:text-green-600 dark:hover:text-green-400 transition duration-300"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FontAwesomeIcon icon={faServer} />
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
