// eslint-disable-next-line import/no-extraneous-dependencies
require('dotenv').config({
  path: `.env.${process.env.NODE_ENV}`,
});

const path = require('path');

const { createFilePath } = require(`gatsby-source-filesystem`);

const sourceDXData = require('./src/utils/source-dx-data');
const getTutorialUpToDate = require('./src/utils/getTutorialUpToDate');
const config = require('./gatsby-config');
const { splitChapter } = require('./src/lib/chapterSegments');

const defaultLanguage = 'en';
const defaultFramework = 'react';

// slug starts and ends with '/' so parts[0] and parts[-1] will be empty
const getSlugParts = (slug) => slug.split('/').filter((p) => !!p);

const onCreateGuideNode = ({ actions, node, slug }) => {
  const { createNodeField } = actions;
  const parts = getSlugParts(slug);
  const [guide] = parts;

  createNodeField({ node, name: 'guide', value: guide });
  createNodeField({ node, name: 'slug', value: slug });
  createNodeField({ node, name: 'permalink', value: `${config.siteMetadata.permalink}${slug}` });
  createNodeField({ node, name: 'pageType', value: 'guide' });
};

const createTutorialUpToDateField = ({ createNodeField, node, guide, framework, language }) => {
  const { storybookVersion, tutorialStatus } = config.siteMetadata;
  const tutorialUpToDate = getTutorialUpToDate({
    tutorialStatus,
    storybookVersion,
    guide,
    framework,
    language,
  });
  if (tutorialUpToDate !== undefined) {
    createNodeField({ node, name: 'tutorialUpToDate', value: tutorialUpToDate });
  }
};

const onCreateNonFrameworkChapterNode = ({ actions, node, slug }) => {
  const { createNodeField } = actions;
  const parts = getSlugParts(slug);
  const [guide, language, chapter] = parts;

  createNodeField({ node, name: 'guide', value: guide });
  createNodeField({ node, name: 'slug', value: slug });
  createNodeField({ node, name: 'permalink', value: `${config.siteMetadata.permalink}${slug}` });
  createNodeField({ node, name: 'language', value: language });
  createNodeField({ node, name: 'chapter', value: chapter });
  createNodeField({ node, name: 'pageType', value: 'chapter' });
  createNodeField({ node, name: 'isDefaultTranslation', value: language === defaultLanguage });
  createTutorialUpToDateField({ createNodeField, node, guide, language });
};

const onCreateFrameworkChapterNode = ({ actions, node, slug }) => {
  const { createNodeField } = actions;
  const parts = getSlugParts(slug);
  const [guide, framework, language, chapter] = parts;

  createNodeField({ node, name: 'guide', value: guide });
  createNodeField({ node, name: 'slug', value: slug });
  createNodeField({ node, name: 'permalink', value: `${config.siteMetadata.permalink}${slug}` });
  createNodeField({ node, name: 'framework', value: framework });
  createNodeField({ node, name: 'language', value: language });
  createNodeField({ node, name: 'chapter', value: chapter });
  createNodeField({ node, name: 'pageType', value: 'chapter' });
  createNodeField({
    node,
    name: 'isDefaultTranslation',
    value: language === defaultLanguage && framework === defaultFramework,
  });
  createTutorialUpToDateField({ createNodeField, node, guide, framework, language });
};

exports.onCreateNode = ({ node, getNode, actions }) => {
  if (node.internal.type === 'MarkdownRemark') {
    const slug = createFilePath({
      node,
      getNode,
      basePath: 'content',
    });

    // slug starts and ends with '/' so parts[0] and parts[-1] will be empty
    const parts = slug.split('/').filter((p) => !!p);

    if (parts.length === 1) {
      onCreateGuideNode({ actions, node, slug });
      return;
    }

    if (parts.length === 3) {
      onCreateNonFrameworkChapterNode({ actions, node, slug });
      return;
    }

    if (parts.length === 4) {
      onCreateFrameworkChapterNode({ actions, node, slug });
      return;
    }

    throw new Error(`Unexpected node path of length !== 1 || !== 4: ${slug}`);
  }
};

const createChapterPage = ({ createPage, node }) => {
  const { guide, slug, framework, language, chapter, pageType, isDefaultTranslation, permalink } =
    node.fields;

  createPage({
    path: slug,
    component: path.resolve(`./src/components/screens/ChapterScreen/index.js`),
    context: {
      // Data passed to context is available in page queries as GraphQL variables.
      guide,
      slug,
      framework,
      language,
      chapter,
      pageType,
      permalink,
      isDefaultTranslation,
    },
  });
};

const createGuidePage = ({ createPage, node }) => {
  const { guide, slug, pageType, permalink } = node.fields;

  createPage({
    path: slug,
    component: path.resolve(`./src/components/screens/GuideScreen/index.js`),
    context: {
      // Data passed to context is available in page queries as GraphQL variables.
      guide,
      slug,
      permalink,
      pageType,
    },
  });
};

exports.createPages = ({ graphql, actions }) => {
  const { createPage } = actions;

  return new Promise((resolve) => {
    graphql(`
      {
        pages: allMarkdownRemark {
          edges {
            node {
              fields {
                guide
                slug
                framework
                language
                chapter
                pageType
              }
            }
          }
        }
      }
    `).then(
      ({
        data: {
          pages: { edges },
        },
      }) => {
        edges.forEach(({ node }) => {
          const { pageType, slug } = node.fields;

          if (pageType === 'chapter') {
            createChapterPage({ createPage, node });
            return;
          }

          if (pageType === 'guide') {
            createGuidePage({ createPage, node });
            return;
          }

          throw new Error(`Unexpected pageType !== 'chapter' || !== 'guide': ${slug}`);
        });
        resolve();
      }
    );
  });
};

// Optional guide frontmatter. Declared so the landing page query is valid even when no guide
// sets them (Gatsby only infers fields that appear in content).
exports.createSchemaCustomization = ({ actions }) => {
  actions.createTypes(`
    type MarkdownRemarkFrontmatter {
      isNew: Boolean
      themeGradientName: String
    }
  `);
};

// A chapter's HTML, split into the parts ChapterBody renders with components (snippets, tab
// groups, callouts) and the HTML between them. Done here so that readers do not download and
// run an HTML parser. Gatsby caches query results: after changing the splitter itself, run
// `yarn clean` to see the change in chapters that were not edited.
exports.createResolvers = ({ createResolvers }) => {
  createResolvers({
    MarkdownRemark: {
      segments: {
        type: 'JSON',
        resolve: async (source, args, context, info) => {
          const { resolve: resolveHtml } = info.schema.getType('MarkdownRemark').getFields().html;
          const html = await resolveHtml(source, {}, context, info);
          return splitChapter(html ?? '');
        },
      },
    },
  });
};

exports.sourceNodes = async ({ actions, createNodeId, createContentDigest }) => {
  // Skip DX data retrieval if SKIP_DX_DATA environment variable is set
  const isSkipDataEnabled = process.env.SKIP_DX_DATA;

  await sourceDXData({
    actions,
    createNodeId,
    createContentDigest,
    isDxDataEnabled: isSkipDataEnabled,
  });
};
