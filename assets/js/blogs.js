document.addEventListener("DOMContentLoaded", initializeBlogs);

let blogsData = [];

// ========================================
// 1. INITIALIZE BLOGS
// ========================================

async function initializeBlogs() {
  const blogList = document.getElementById("blog-list");
  const blogOverview = document.getElementById("blog-overview");

  if (!blogList || !blogOverview) {
    console.error("Blog containers not found.");
    return;
  }

  try {
    const response = await fetch("assets/js/blogs-content.json");

    if (!response.ok) {
      throw new Error(`Unable to fetch blogs: ${response.status}`);
    }

    const data = await response.json();

    blogsData = data.blogs || [];

    if (!blogsData.length) {
      blogList.textContent = "No blogs available.";
      blogOverview.textContent = "No articles available.";
      return;
    }

    renderBlogCards();

    // Select blog based on URL.
    const params = new URLSearchParams(window.location.search);
    const requestedSlug = params.get("expandBlog");

    const requestedBlog = blogsData.find(
      (blog) => blog.id === requestedSlug || blog.slug === requestedSlug,
    );

    // If URL has no matching blog, select the first one.
    const initialBlog = requestedBlog || blogsData[0];

    selectBlog(initialBlog.id, false);

    // Register event listeners.
    setupBlogEvents();
  } catch (error) {
    console.error("Blog initialization failed:", error);

    blogList.textContent = "Unable to load blogs. Please try again later.";
    blogOverview.textContent = "Unable to load the article.";
  }
}

// ========================================
// 2. GENERATE BLOG CARDS
// ========================================

function renderBlogCards() {
  const blogList = document.getElementById("blog-list");

  blogList.replaceChildren();

  blogsData.forEach((blog) => {
    const blogCard = document.createElement("div");
    blogCard.className = "blog-card";
    blogCard.dataset.blogId = blog.id;

    const cardContent = document.createElement("div");
    cardContent.className = "card-content";

    // Blog date.
    const blogMeta = document.createElement("div");
    blogMeta.className = "blog-meta";

    const date = document.createElement("p");
    date.textContent = blog.publishedDate || "";

    blogMeta.appendChild(date);

    // Blog title.
    const title = document.createElement("h3");
    title.innerHTML = blog.title || "";

    // Blog excerpt.
    const excerpt = document.createElement("p");
    excerpt.textContent = blog.excerpt || "";

    // Buttons container.
    const buttonAlign = document.createElement("div");
    buttonAlign.className = "button-align";

    // Read More.
    const readMoreButton = document.createElement("button");
    readMoreButton.type = "button";
    readMoreButton.className = "read-more clickable-text";
    readMoreButton.dataset.blogId = blog.id;

    const readMoreText = document.createTextNode("Read More ");

    const arrow = document.createElement("img");
    arrow.src = "assets/images/icons/caret-forward.svg";
    arrow.alt = "Read more";

    readMoreButton.appendChild(readMoreText);
    readMoreButton.appendChild(arrow);

    // Share.
    const shareWrapper = document.createElement("div");
    shareWrapper.className = "share-wrapper";

    const shareButton = document.createElement("button");
    shareButton.type = "button";
    shareButton.className = "share-btn clickable-text";

    shareButton.innerHTML = `
            Share
            <ion-icon name="share-social-outline"></ion-icon>
        `;

    shareWrapper.appendChild(shareButton);
    shareWrapper.appendChild(createSharePopover(blog));

    buttonAlign.appendChild(readMoreButton);
    buttonAlign.appendChild(shareWrapper);

    cardContent.appendChild(blogMeta);
    cardContent.appendChild(title);
    cardContent.appendChild(excerpt);
    cardContent.appendChild(buttonAlign);

    blogCard.appendChild(cardContent);

    blogList.appendChild(blogCard);
  });
}

// ========================================
// 3. CREATE SHARE POPOVER
// ========================================

function createSharePopover(blog) {
  const sharePopover = document.createElement("div");
  sharePopover.className = "share-popover";

  const blogUrl = getBlogUrl(blog);

  // Copy link.
  const copyLink = document.createElement("a");
  copyLink.href = "#";
  copyLink.className = "copy-link";
  copyLink.title = "Copy URL";

  const copyImage = document.createElement("img");
  copyImage.src = "assets/images/icons/icons8-copy-link-40.png";
  copyImage.alt = "Copy Link";

  copyLink.appendChild(copyImage);

  // LinkedIn.
  const linkedinLink = document.createElement("a");
  linkedinLink.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(blogUrl)}`;

  linkedinLink.className = "linkedin-link";
  linkedinLink.target = "_blank";
  linkedinLink.rel = "noopener noreferrer";
  linkedinLink.title = "Share on LinkedIn";

  const linkedinImage = document.createElement("img");
  linkedinImage.src = "assets/images/icons/icons8-linkedin.svg";
  linkedinImage.alt = "LinkedIn";

  linkedinLink.appendChild(linkedinImage);

  // Facebook.
  const facebookLink = document.createElement("a");
  facebookLink.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(blogUrl)}`;

  facebookLink.className = "facebook-link";
  facebookLink.target = "_blank";
  facebookLink.rel = "noopener noreferrer";
  facebookLink.title = "Share on Facebook";

  const facebookImage = document.createElement("img");
  facebookImage.src = "assets/images/icons/icons8-facebook.svg";
  facebookImage.alt = "Facebook";

  facebookLink.appendChild(facebookImage);

  sharePopover.appendChild(copyLink);
  sharePopover.appendChild(linkedinLink);
  sharePopover.appendChild(facebookLink);

  return sharePopover;
}

// ========================================
// 4. BLOG CLICK EVENTS
// ========================================

function setupBlogEvents() {
  // Event delegation for both blog cards and article share buttons.
  document.addEventListener("click", async function (event) {
    // SHARE BUTTON.
    const shareButton = event.target.closest(".share-btn");

    if (shareButton) {
      event.preventDefault();
      event.stopPropagation();

      const currentPopover =
        shareButton.parentElement.querySelector(".share-popover");

      if (!currentPopover) return;

      // Close other open popovers.
      document.querySelectorAll(".share-popover.active").forEach((popover) => {
        if (popover !== currentPopover) {
          popover.classList.remove("active");
        }
      });

      currentPopover.classList.toggle("active");

      return;
    }

    // COPY LINK.
    const copyLink = event.target.closest(".copy-link");

    if (copyLink) {
      event.preventDefault();
      event.stopPropagation();

      const shareWrapper = copyLink.closest(".share-wrapper");

      const blogCard = copyLink.closest(".blog-card");

      let blog;

      if (blogCard) {
        blog = getBlogById(blogCard.dataset.blogId);
      } else {
        const selectedBlogId = document.querySelector(".blog-card.active-blog")
          ?.dataset.blogId;

        blog = getBlogById(selectedBlogId);
      }

      if (blog) {
        await copyBlogLink(getBlogUrl(blog));
      }

      return;
    }

    // CLOSE POPOVERS WHEN CLICKING OUTSIDE.
    if (!event.target.closest(".share-wrapper")) {
      document.querySelectorAll(".share-popover.active").forEach((popover) => {
        popover.classList.remove("active");
      });
    }

    // BLOG CARD OR READ MORE CLICK.
    const blogCard = event.target.closest(".blog-card");

    if (blogCard) {
      // Ignore clicks on share controls.
      if (event.target.closest(".share-wrapper")) {
        return;
      }

      selectBlog(blogCard.dataset.blogId, true);
    }
  });

  // Browser back and forward navigation.
  window.addEventListener("popstate", function () {
    const params = new URLSearchParams(window.location.search);
    const requestedSlug = params.get("expandBlog");

    const blog = blogsData.find(
      (item) => item.id === requestedSlug || item.slug === requestedSlug,
    );

    if (blog) {
      selectBlog(blog.id, false);
    } else if (blogsData.length) {
      selectBlog(blogsData[0].id, false);
    }
  });
}

// ========================================
// 5. SELECT BLOG
// ========================================

function selectBlog(blogId, updateUrl = true) {
  const blog = getBlogById(blogId);

  if (!blog) {
    console.error("Blog not found:", blogId);
    return;
  }

  // Remove active class from all cards.
  document.querySelectorAll(".blog-card").forEach((card) => {
    card.classList.remove("active-blog");
  });

  // Add active class to selected card.
  const selectedCard = Array.from(document.querySelectorAll(".blog-card")).find(
    (card) => card.dataset.blogId === blog.id,
  );

  if (selectedCard) {
    selectedCard.classList.add("active-blog");
  }

  // Render article.
  renderBlogArticle(blog);

  // Update URL without reloading the page.
  if (updateUrl) {
    const url = new URL(window.location.href);

    url.searchParams.set("expandBlog", blog.slug || blog.id);

    history.pushState({ blogId: blog.id }, "", url);
  }

  // Update metadata.
  updateBlogMeta(blog);

  // Display article container.
  const blogOverview = document.getElementById("blog-overview");

  blogOverview.style.display = "block";
}

// ========================================
// 6. RENDER SELECTED ARTICLE
// ========================================

function renderBlogArticle(blog) {
  const blogOverview = document.getElementById("blog-overview");

  blogOverview.replaceChildren();

  // Main article card.
  const overviewCard = document.createElement("div");
  overviewCard.className = "overview-card";

  // Article image.
  const cardImage = document.createElement("div");
  cardImage.className = "card-image";

  const image = document.createElement("img");

  image.src = blog.image || "";
  image.alt = blog.imageAlt || blog.title || "";
  image.className = "image-blog";

  cardImage.appendChild(image);

  // Article content.
  const articleContent = document.createElement("div");
  articleContent.className = "blog-details-paragraph";

  // Article title.
  const articleTitle = document.createElement("h1");
  articleTitle.className = "blog-article-title";
  articleTitle.innerHTML = blog.title || "";

  articleContent.appendChild(articleTitle);

  // Article sections.
  (blog.content || []).forEach((section) => {
    const sectionContainer = document.createElement("div");
    sectionContainer.className = "blog-article-section";

    // Section heading.
    if (section.heading) {
      const heading = document.createElement("h2");
      heading.className = "blog-article-heading";
      heading.textContent = section.heading;

      sectionContainer.appendChild(heading);
    }

    // Paragraphs.
    (section.paragraphs || []).forEach((paragraph) => {
      const paragraphElement = document.createElement("p");
      paragraphElement.className = "blog-article-paragraph";

      // Supports links, bold, italic, etc.
      paragraphElement.innerHTML = paragraph;

      sectionContainer.appendChild(paragraphElement);
    });

    // List items.
    if (section.listItems && section.listItems.length) {
      const list = document.createElement("ul");

      list.className = "blog-article-list";

      section.listItems.forEach((item) => {
        const listItem = document.createElement("li");
        const listParagraph = document.createElement("p");
        // Supports inline HTML inside list items.
        listParagraph.innerHTML = item;
        listItem.appendChild(listParagraph);
        list.appendChild(listItem);
      });

      sectionContainer.appendChild(list);
    }

    articleContent.appendChild(sectionContainer);
  });

  // Assemble article.
  overviewCard.appendChild(cardImage);
  overviewCard.appendChild(articleContent);

  // Article metadata.
  const articleDivider = document.createElement("hr");

  const blogMeta = document.createElement("div");
  blogMeta.className = "blog-meta-overview";

  const date = document.createElement("p");
  date.textContent = blog.publishedDate || "";

  const shareWrapper = document.createElement("div");
  shareWrapper.className = "share-wrapper";

  const shareButton = document.createElement("button");
  shareButton.type = "button";
  shareButton.className = "share-btn clickable-text";

  shareButton.innerHTML = `
        Share
        <ion-icon name="share-social-outline"></ion-icon>
    `;

  shareWrapper.appendChild(shareButton);
  shareWrapper.appendChild(createSharePopover(blog));

  blogMeta.appendChild(date);
  blogMeta.appendChild(shareWrapper);

  // Add everything to the right column.
  // blogOverview.appendChild(overviewCard);
  // blogOverview.appendChild(articleDivider);
  // blogOverview.appendChild(blogMeta);
  const metadataSection = document.createElement("div");
  metadataSection.className = "blog-article-section";

  metadataSection.appendChild(articleDivider);
  metadataSection.appendChild(blogMeta);

  // Keep divider and metadata inside article content.
  articleContent.appendChild(metadataSection);

  // Add complete article to right column.
  blogOverview.appendChild(overviewCard);
  // Reset the article container's scroll position.
  blogOverview.scrollTop = 0;
  articleContent.scrollTop = 0;

  // Scroll to the beginning of the newly selected article.
  requestAnimationFrame(() => {
    blogOverview.scrollIntoView({
      behavior: "instant",
      block: "start",
    });
  });
}

// ========================================
// 7. GET BLOG BY ID
// ========================================

function getBlogById(blogId) {
  return blogsData.find((blog) => blog.id === blogId);
}

// ========================================
// 8. GENERATE BLOG URL
// ========================================

function getBlogUrl(blog) {
  const url = new URL(window.location.href);

  url.search = "";

  url.searchParams.set("expandBlog", blog.slug || blog.id);

  url.hash = "";

  return url.toString();
}

// ========================================
// 9. COPY BLOG LINK
// ========================================

async function copyBlogLink(url) {
  try {
    if (!navigator.clipboard) {
      throw new Error("Clipboard API is unavailable.");
    }

    await navigator.clipboard.writeText(url);

    alert("Blog link copied successfully!");
  } catch (error) {
    console.error("Unable to copy blog link:", error);

    alert("Unable to copy the link. Please copy it from the address bar.");
  }
}

// ========================================
// 10. UPDATE PAGE METADATA
// ========================================

function updateBlogMeta(blog) {
  document.title = `${blog.title} | TripMeld`;

  updateMetaTag("description", blog.excerpt);

  updateMetaTag("og:title", blog.title);
  updateMetaTag("og:description", blog.excerpt);

  if (blog.image) {
    const imageUrl = new URL(blog.image, window.location.href).href;

    updateMetaTag("og:image", imageUrl);
  }

  updateMetaTag("og:url", getBlogUrl(blog));
}

function updateMetaTag(name, content) {
  let metaTag;

  if (name.startsWith("og:")) {
    metaTag = document.querySelector(`meta[property="${name}"]`);

    if (!metaTag) {
      metaTag = document.createElement("meta");
      metaTag.setAttribute("property", name);

      document.head.appendChild(metaTag);
    }
  } else {
    metaTag = document.querySelector(`meta[name="${name}"]`);

    if (!metaTag) {
      metaTag = document.createElement("meta");
      metaTag.setAttribute("name", name);

      document.head.appendChild(metaTag);
    }
  }

  metaTag.setAttribute("content", content || "");
}
