import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import useProtectedRoute from '../../../../components/ProtectedRoute';
import Layout from '../../../../components/Layout';
import api from '../../../../lib/api';

export default function AdminBrandCyclesPage() {
  const { user, loading } = useProtectedRoute();
  const router = useRouter();

  // Redirect this route to Brands page
  useEffect(() => {
    if (!loading) {
      router.replace('/dashboard/admin/brands');
    }
  }, [loading, router]);
  const [cycles, setCycles] = useState([]);
  const [brands, setBrands] = useState([]);
  const [selectedBrand, setSelectedBrand] = useState(null);

  const [form, setForm] = useState({
    cycleId: '',
    brandId: '',
    sbuTeamId: '',
    services: {
      solutions: { active: false, filled: false },
      media: { active: false, filled: false },
      tech: { active: false, filled: false },
      seo: { active: false, filled: false },
      martech: { active: false, filled: false },
      fluence: { active: false, filled: false },
      smp: { active: false, filled: false }
    },
    sbuBrandPOCName: '',
    phoneNumber: '',
    schbangSPOC: '',
    emailId: '',
    designation: ''
  });

  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!loading && user?.role === 'ADMIN') {
      api.get('/admin/cycles').then((res) => {
        setCycles(res.data);
        if (res.data[0]) {
          setForm((f) => ({ ...f, cycleId: res.data[0]._id }));
        }
      });
      api.get('/admin/brands').then((res) => {
        setBrands(res.data);
        if (res.data[0]) {
          handleBrandChange(res.data[0]._id, res.data);
        }
      });
    }
  }, [loading, user]);

  const handleBrandChange = (brandId, list = null) => {
    const arr = list || brands;
    const b = arr.find((x) => x._id === brandId);
    setSelectedBrand(b || null);
    setForm((prev) => ({
      ...prev,
      brandId,
      sbuTeamId: '',
      services: b?.services || prev.services
    }));
  };

  const toggleService = (key) => {
    setForm((prev) => ({
      ...prev,
      services: {
        ...prev.services,
        [key]: {
          ...prev.services[key],
          active: !prev.services[key].active
        }
      }
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      await api.post('/admin/brand-cycles', form);
      setMessage('Brand-cycle created');
    } catch (err) {
      setMessage(err.response?.data?.message || 'Error creating brand-cycle');
    }
  };

  if (loading || !user) return null;
  // After redirect, render nothing
  return null;
}
