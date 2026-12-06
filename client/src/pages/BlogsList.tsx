import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { Eye, EyeOff, PlusCircle, Search, Trash2, RotateCcw, Edit3 } from 'lucide-react';
import { isSuperAdmin } from '../utils/auth';

export const BlogsList: React.FC = () => {
  const superAdmin = isSuperAdmin();
  const [blogs, setBlogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [updatingBlogId, setUpdatingBlogId] = useState<number | null>(null);
  const [showTrash, setShowTrash] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    category: 'Income Tax',
    read_time: '5 mins',
    author: 'CA Praveen Jain',
    excerpt: '',
    status: 'published',
  });

  useEffect(() => {
    fetchBlogs();
  }, []);

  const fetchBlogs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/blogs');
      setBlogs(res.data || []);
    } catch (err) {
      console.error('Error fetching blogs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTitleChange = (val: string) => {
    setFormData((prev) => ({
      ...prev,
      title: val,
      slug: prev.slug || val.toLowerCase().trim().replace(/[^a-z0-9-/]/g, '-').replace(/-+/g, '-'),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/admin/blogs/${editingId}`, formData);
      } else {
        await api.post('/admin/blogs', formData);
      }
      setShowModal(false);
      fetchBlogs();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to save blog post');
    }
  };

  const handleArchive = async (blog: any) => {
    if (!window.confirm(`Move "${blog.title}" to Trash? Super Admin can restore or permanently delete it.`)) return;
    try {
      await api.patch(`/admin/blogs/${blog.id}/archive`);
      setBlogs((current) => current.filter((item) => item.id !== blog.id));
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to move blog post to Trash.');
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await api.patch(`/admin/blogs/${id}/restore`);
      setBlogs((current) => current.map((blog) => blog.id === id ? { ...blog, deleted_at: null } : blog));
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to restore blog post.');
    }
  };

  const handlePermanentDelete = async (blog: any) => {
    if (!window.confirm(`Permanently delete "${blog.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/blogs/${blog.id}`);
      setBlogs((current) => current.filter((item) => item.id !== blog.id));
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to permanently delete blog post.');
    }
  };

  const handleEdit = async (id: number) => {
    try {
      const { data } = await api.get(`/admin/blogs/${id}`);
      setEditingId(id);
      setFormData({
        title: data.title || '',
        slug: data.slug || '',
        category: data.category || 'General',
        read_time: data.read_time || '5 mins',
        author: data.author || '',
        excerpt: data.excerpt || '',
        status: data.status || 'draft'
      });
      setShowModal(true);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to load blog post.');
    }
  };

  const handleToggleVisibility = async (blog: any) => {
    const status = blog.status === 'published' ? 'draft' : 'published';
    setUpdatingBlogId(blog.id);
    try {
      await api.put(`/admin/blogs/${blog.id}`, { status });
      setBlogs((current) => current.map((item) => item.id === blog.id ? { ...item, status } : item));
    } catch (err) {
      alert('Failed to update blog visibility.');
    } finally {
      setUpdatingBlogId(null);
    }
  };

  const filteredBlogs = blogs.filter((b) =>
    Boolean(b.deleted_at) === showTrash &&
    (
      b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.category.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Blog & Tax Updates Hub</h1>
          <p className="text-xs text-slate-500 mt-1">Admins can create, edit, publish, and move articles to Trash. Only Super Admin can restore or permanently delete.</p>
        </div>
        <div className="flex items-center gap-2">
          {superAdmin && (
            <button
              type="button"
              onClick={() => setShowTrash((current) => !current)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Trash2 className="h-4 w-4" /> {showTrash ? 'Active Articles' : 'Trash'}
            </button>
          )}
          {!showTrash && <button
          onClick={() => {
            setEditingId(null);
            setFormData({
              title: '',
              slug: '',
              category: 'Income Tax',
              read_time: '5 mins',
              author: 'CA Praveen Jain',
              excerpt: '',
              status: 'published',
            });
            setShowModal(true);
          }}
          className="bg-red-600 hover:bg-red-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 transition-all cursor-pointer shadow-md shadow-red-600/20"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add New Post</span>
          </button>}
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center space-x-3 shadow-xs">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by article title or category..."
          className="w-full bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400"
        />
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs">
        {loading ? (
          <div className="text-center py-12 text-xs text-slate-500">Loading articles...</div>
        ) : filteredBlogs.length === 0 ? (
          <div className="text-center py-12 text-xs text-slate-400">          No {showTrash ? 'trashed ' : ''}blog posts found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4 rounded-l-lg">Article Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Author</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right rounded-r-lg">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBlogs.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {b.title}
                      {b.deleted_at && <span className="ml-2 text-[10px] font-semibold text-amber-700">IN TRASH</span>}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-red-600">{b.category}</td>
                    <td className="py-3.5 px-4 text-slate-500">{b.author}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        b.deleted_at
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : b.status === 'published'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {b.deleted_at ? 'TRASHED' : b.status === 'published' ? 'PUBLISHED' : 'HIDDEN'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      {!b.deleted_at && <button
                        onClick={() => handleToggleVisibility(b)}
                        disabled={updatingBlogId === b.id}
                        aria-label={b.status === 'published' ? 'Hide blog from the website' : 'Publish blog on the website'}
                        title={b.status === 'published' ? 'Hide from website' : 'Publish to website'}
                        className="p-1 text-slate-400 hover:text-amber-700 cursor-pointer disabled:opacity-50"
                      >
                        {b.status === 'published' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>}
                      {!b.deleted_at && <button
                        onClick={() => void handleEdit(b.id)}
                        aria-label="Edit blog post"
                        title="Edit article"
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>}
                      {!b.deleted_at && <button
                        onClick={() => void handleArchive(b)}
                        aria-label="Move blog post to Trash"
                        title="Move to Trash"
                        className="p-1 text-slate-400 hover:text-amber-700 cursor-pointer"
                      >
                        <EyeOff className="w-4 h-4" />
                      </button>}
                      {superAdmin && b.deleted_at && (
                        <button
                          onClick={() => void handleRestore(b.id)}
                          aria-label="Restore blog post"
                          title="Restore article"
                          className="p-1 text-slate-400 hover:text-emerald-700 cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      )}
                      {superAdmin && (
                        <button
                          onClick={() => void handlePermanentDelete(b)}
                          aria-label="Permanently delete blog post"
                          title="Permanently delete (Super Admin only)"
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-lg space-y-4 shadow-xl">
            <h2 className="text-base font-bold text-slate-900">{editingId ? 'Edit Article' : 'Create Article'}</h2>
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 outline-none focus:bg-white focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">URL Slug</label>
                <input
                  type="text"
                  required
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-red-600 font-mono font-bold outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 outline-none"
                  >
                    <option value="Income Tax">Income Tax</option>
                    <option value="GST">GST</option>
                    <option value="MCA / ROC">MCA / ROC</option>
                    <option value="TDS & TCS">TDS & TCS</option>
                    <option value="Business Registration">Business Registration</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Author</label>
                  <input
                    type="text"
                    value={formData.author}
                    onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Excerpt Summary</label>
                <textarea
                  rows={3}
                  value={formData.excerpt}
                  onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 outline-none focus:bg-white focus:border-red-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-red-600 text-white font-bold hover:bg-red-700 cursor-pointer shadow-md shadow-red-600/20"
                >
                  Save Post
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
