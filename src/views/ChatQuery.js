import React from 'react';
import { useNavigate } from 'react-router-dom';
import Loader from '../components/Loader/Loader';
import { axios } from '../config/https';
import constants from '../util/constans';
import { getUserInfo } from '../util/localStorageInfo';

function isAdminUser(user) {
    return Number(user?.idrol) === 1 || Number(user?.idroles) === 1;
}

function chatTitle(chat) {
    const name = String(chat?.name || '').trim();
    const phone = String(chat?.phone || '').trim();
    if (name && name !== phone) return name;
    return phone || 'Conversación';
}

function ChatQuery() {
    const navigate = useNavigate();
    const isAdmin = isAdminUser(getUserInfo());
    const [phrase, setPhrase] = React.useState('');
    const [companyId, setCompanyId] = React.useState('');
    const [companies, setCompanies] = React.useState([]);
    const [result, setResult] = React.useState(null);
    const [favorites, setFavorites] = React.useState([]);
    const [keywords, setKeywords] = React.useState('');
    const [speaker, setSpeaker] = React.useState('contact');
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState('');
    const [page, setPage] = React.useState(1);

    const loadFavorites = React.useCallback(() => {
        axios.get(`${constants.apiurl}/api/chats/queries`).then((response) => {
            setFavorites(Array.isArray(response.data) ? response.data : []);
        }).catch((requestError) => {
            setError(requestError.response?.data?.error || 'No fue posible cargar las búsquedas guardadas.');
        });
    }, []);

    React.useEffect(() => {
        loadFavorites();
        if (!isAdmin) return undefined;
        axios.get(`${constants.apiurl}/api/chats/companies`).then((response) => {
            const rows = Array.isArray(response.data) ? response.data : [];
            setCompanies(rows);
            if (rows.length === 1) setCompanyId(String(rows[0].idcompany));
        }).catch(() => setCompanies([]));
        return undefined;
    }, [isAdmin, loadFavorites]);

    const applyResult = (data, nextPage) => {
        setResult(data);
        setPage(nextPage);
        setKeywords((data?.filters?.keywords || []).join(', '));
        setSpeaker(data?.filters?.speaker || 'any');
        setError('');
    };

    const search = async ({ filters = null, nextPage = 1, nextPhrase = phrase, nextCompanyId = companyId } = {}) => {
        if (isAdmin && !nextCompanyId) {
            setError('Selecciona una empresa.');
            return;
        }
        setLoading(true);
        setError('');
        try {
            const body = {
                page: nextPage,
                pageSize: 40,
                companyId: nextCompanyId ? Number(nextCompanyId) : undefined,
            };
            if (filters) body.filters = filters;
            else body.phrase = nextPhrase;
            const response = await axios.post(`${constants.apiurl}/api/chats/query`, body);
            applyResult(response.data, nextPage);
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'No fue posible buscar.');
        } finally {
            setLoading(false);
        }
    };

    const currentFilters = () => ({
        campaign: result?.filters?.campaign || 'none',
        campaignName: result?.filters?.campaignName || '',
        keywords: keywords.split(',').map((word) => word.trim()).filter(Boolean),
        speaker,
    });

    const openInChats = (filters, label, favoriteCompanyId) => {
        const params = new URLSearchParams();
        if (filters?.campaign && filters.campaign !== 'none') params.set('qCampaign', String(filters.campaign));
        if (filters?.keywords?.length) params.set('qKeywords', filters.keywords.join(','));
        if (filters?.speaker) params.set('qSpeaker', filters.speaker);
        if (label) params.set('qLabel', label);
        const scopedCompany = favoriteCompanyId || companyId;
        if (isAdmin && scopedCompany) params.set('companyIds', String(scopedCompany));
        navigate(`/admin/chatsws?${params.toString()}`);
    };

    const saveFavorite = async () => {
        if (!result?.filters) return;
        const name = window.prompt('Nombre de la búsqueda');
        if (!name || !name.trim()) return;
        setLoading(true);
        try {
            await axios.post(`${constants.apiurl}/api/chats/queries`, {
                name: name.trim(),
                phrase: result.phrase || phrase,
                companyId: result.companyId || (companyId ? Number(companyId) : undefined),
                filters: currentFilters(),
            });
            loadFavorites();
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'No fue posible guardar la búsqueda.');
        } finally {
            setLoading(false);
        }
    };

    const runFavorite = (favorite) => {
        if (isAdmin && favorite.companyId) setCompanyId(String(favorite.companyId));
        if (favorite.phrase) setPhrase(favorite.phrase);
        search({
            filters: favorite.filters,
            nextPhrase: favorite.phrase,
            nextCompanyId: favorite.companyId || companyId,
        });
    };

    const removeFavorite = async (favorite) => {
        if (!window.confirm(`¿Eliminar "${favorite.name}"?`)) return;
        try {
            await axios.delete(`${constants.apiurl}/api/chats/queries/${favorite.id}`);
            loadFavorites();
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'No fue posible eliminar la búsqueda.');
        }
    };

    const openChat = (chat) => {
        sessionStorage.setItem('wantrack.openChat', JSON.stringify({
            phone: chat.phone,
            phoneNumberId: chat.phoneNumberId,
        }));
        openInChats(currentFilters(), result?.label, result?.companyId);
    };

    const total = Number(result?.total || 0);
    const pageSize = Number(result?.pageSize || 40);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    return (
        <div className="content wa-query-page">
            <Loader active={loading} />
            <div className="wa-query-shell">
                <section className="wa-query-main">
                    <header>
                        <h5>Consultas</h5>
                        <small>Describe a quiénes quieres encontrar. El inbox de nombre y teléfono no cambia.</small>
                    </header>
                    <form onSubmit={(event) => { event.preventDefault(); search({ nextPage: 1 }); }}>
                        {isAdmin && (
                            <select value={companyId} onChange={(event) => setCompanyId(event.target.value)}>
                                <option value="">Selecciona una empresa</option>
                                {companies.map((company) => (
                                    <option key={company.idcompany} value={company.idcompany}>{company.name}</option>
                                ))}
                            </select>
                        )}
                        <textarea
                            value={phrase}
                            placeholder="Ejemplo: buscar en la última campaña los usuarios que preguntaron por lomo"
                            onChange={(event) => setPhrase(event.target.value)}
                        />
                        <button type="submit">Buscar</button>
                    </form>
                    {error ? <p className="wa-query-error">{error}</p> : null}
                    {result && (
                        <div className="wa-query-interpreted">
                            <strong>{result.label}</strong>
                            <label>
                                Palabras
                                <input value={keywords} onChange={(event) => setKeywords(event.target.value)} />
                            </label>
                            <label>
                                Quién habló
                                <select value={speaker} onChange={(event) => setSpeaker(event.target.value)}>
                                    <option value="contact">Mensajes del contacto</option>
                                    <option value="any">Todos los mensajes</option>
                                </select>
                            </label>
                            <div className="wa-query-actions">
                                <button type="button" onClick={() => search({ filters: currentFilters(), nextPage: 1 })}>Actualizar</button>
                                <button type="button" className="primary" onClick={() => openInChats(currentFilters(), result.label, result.companyId)}>Ver en chats</button>
                                <button type="button" onClick={saveFavorite}>Guardar</button>
                            </div>
                        </div>
                    )}
                    <div className="wa-query-results">
                        {result && result.data?.length === 0 && !loading ? <p>No hay conversaciones con este filtro.</p> : null}
                        {(result?.data || []).map((chat) => (
                            <button type="button" key={`${chat.phone}-${chat.phoneNumberId}`} className="wa-query-row" onClick={() => openChat(chat)}>
                                <strong>{chatTitle(chat)}</strong>
                                <span>{chat.search_snippet || chat.last_message_preview || chat.phone}</span>
                                <small>{[chat.companyName, chat.lineName].filter(Boolean).join(' · ')}</small>
                            </button>
                        ))}
                    </div>
                    {result && totalPages > 1 && (
                        <div className="wa-query-pager">
                            <button type="button" disabled={page <= 1} onClick={() => search({ filters: currentFilters(), nextPage: page - 1 })}>Anterior</button>
                            <span>{page} / {totalPages}</span>
                            <button type="button" disabled={page >= totalPages} onClick={() => search({ filters: currentFilters(), nextPage: page + 1 })}>Siguiente</button>
                        </div>
                    )}
                </section>
                <aside>
                    <h6>Favoritas</h6>
                    {favorites.length === 0 ? <p>Todavía no guardas búsquedas.</p> : favorites.map((favorite) => (
                        <div key={favorite.id} className="wa-query-favorite">
                            <button type="button" onClick={() => runFavorite(favorite)}>
                                <strong>{favorite.name}</strong>
                                <small>{favorite.phrase}</small>
                            </button>
                            <button type="button" onClick={() => openInChats(favorite.filters, favorite.name, favorite.companyId)}>Ver en chats</button>
                            <button type="button" onClick={() => removeFavorite(favorite)}>Eliminar</button>
                        </div>
                    ))}
                </aside>
            </div>
        </div>
    );
}

export default ChatQuery;
