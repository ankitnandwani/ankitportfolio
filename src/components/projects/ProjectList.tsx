'use client';

import React from 'react';
import '@/src/components/motion/motion.css';
import { useTheme } from '@/design/themeContext';
import { useReducedMotion } from '@/src/components/motion';
import { Project } from '@/src/data/projects';
import ProjectCard from './ProjectCard';


export interface ProjectListProps {
  /**
   * Array of projects to display.
   */
  projects: Project[];
  /**
   * Optional filters to apply (currently supports category filtering).
   */
  filters?: {
    category?: Project['category'];
  };
  /**
   * Optional section heading.
   */
  heading?: string;
  /**
   * Optional section subtitle.
   */
  subtitle?: string;
  /**
   * Optional additional className for styling.
   */
  className?: string;
}

export const ProjectList: React.FC<ProjectListProps> = ({
  projects,
  filters,
  heading,
  subtitle,
  className = '',
}) => {
  const { getThemeTokens } = useTheme();
  const tokens = getThemeTokens();
  const reduced = useReducedMotion();

  // Apply filters
  let filteredProjects = projects;
  if (filters) {
    if (filters.category) {
      filteredProjects = projects.filter(project => project.category === filters.category);
    }
    // Additional filters can be added here in the future
  }

  return (
    <section className={className}>
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Optional Section Header */}
        {heading || subtitle ? (
          <div className="mb-8">
            {heading && (
              <h2
                style={{ color: tokens.colors.text }}
                className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4 tracking-tight"
              >
                {heading}
              </h2>
            )}
            {subtitle && (
              <p
                style={{ color: tokens.colors.text }}
                className="max-w-xl text-base sm:text-lg leading-relaxed opacity-90"
              >
                {subtitle}
              </p>
            )}
          </div>
        ) : null}

        {/* Projects Grid */}
        <div className="project-list grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project, index) => (
            <div
              key={project.id}
              className="project-list-item"
              style={{ '--item-index': index } as React.CSSProperties}
            >
              <ProjectCard project={project} tokens={tokens} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};